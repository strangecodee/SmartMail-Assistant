// background.js

// Background service worker for MV3 extension.
// Receives messages from content script and performs network requests
// to the local backend (avoids mixed-content blocking on https pages).

const DEFAULT_API_URL = "http://localhost:8080";
const API_TIMEOUT = 30000; // 30 seconds

// Get API URL from storage or use default
async function getApiUrl() {
  try {
    const result = await chrome.storage.sync.get(["apiUrl"]);
    return result.apiUrl || DEFAULT_API_URL;
  } catch (error) {
    console.warn("background: Failed to get API URL from storage, using default", error);
    return DEFAULT_API_URL;
  }
}

// Fetch with timeout
function fetchWithTimeout(url, options, timeout = API_TIMEOUT) {
  return Promise.race([
    fetch(url, options),
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error("Request timeout")), timeout)
    ),
  ]);
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || !message.type) {
    console.warn("background: ignoring message without type", message);
    return false;
  }

  // Handle configuration requests first
  if (message.type === "getConfig") {
    getApiUrl().then((url) => {
      sendResponse({ ok: true, apiUrl: url });
    });
    return true;
  }

  if (message.type === "setConfig") {
    chrome.storage.sync
      .set({ apiUrl: message.apiUrl })
      .then(() => {
        sendResponse({ ok: true });
      })
      .catch((error) => {
        sendResponse({ ok: false, error: error.message });
      });
    return true;
  }

  // Handle email generation requests
  if (message.type !== "generateEmail") {
    console.warn("background: ignoring message with unknown type", message.type);
    return false;
  }

  const { emailContent, tone } = message;
  
  // Normalize tone - ensure it's a string or empty string
  const normalizedTone = (tone && typeof tone === "string") ? tone.trim() : "";
  
  console.debug("background: received message", {
    emailContentLen: emailContent?.length,
    tone: normalizedTone || "(none)",
  });

  // Ensure emailContent is a string
  if (typeof emailContent !== "string" || !emailContent.trim()) {
    console.error("background: emailContent missing or not string");
    sendResponse({
      ok: false,
      error: "emailContent is required and must be a non-empty string",
    });
    return false;
  }

  // Validate email content length
  if (emailContent.length > 50000) {
    console.error("background: emailContent too long");
    sendResponse({
      ok: false,
      error: "Email content is too long (max 50,000 characters)",
    });
    return false;
  }

  // Get API URL and make request
  getApiUrl()
    .then(async (apiUrl) => {
      const url = `${apiUrl}/api/email/generate`;
      console.debug("background: sending request to backend", url);

      try {
        const res = await fetchWithTimeout(
          url,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ 
              emailContent: emailContent.trim(), 
              tone: normalizedTone 
            }),
          },
          API_TIMEOUT
        );

        // Backend returns plain text (not JSON) for both success and error
        const text = await res.text().catch(() => "");
        const contentType = res.headers.get("content-type") || "";
        
        console.debug("background: backend responded", {
          status: res.status,
          ok: res.ok,
          contentType: contentType,
          textLength: text ? text.length : 0,
          textSnippet: text ? text.substring(0, 250) : "",
        });

        if (!res.ok) {
          // Backend returns plain text error messages
          let errorMsg = text && text.trim().length > 0 
            ? text.trim() 
            : `HTTP ${res.status}: ${res.statusText}`;
          
          // Truncate very long error messages
          if (errorMsg.length > 500) {
            errorMsg = errorMsg.substring(0, 500) + "...";
          }
          
          console.error("background: backend error", {
            status: res.status,
            statusText: res.statusText,
            error: errorMsg,
            responseText: text?.substring(0, 500)
          });
          
          // Provide user-friendly error messages for common issues
          if (res.status === 500) {
            if (errorMsg.includes("not configured") || errorMsg.includes("API_URL") || errorMsg.includes("API_KEY")) {
              errorMsg = "Backend configuration error: API URL or API Key not configured. Please check application.properties";
            } else if (errorMsg.includes("Gemini API error")) {
              errorMsg = "Gemini API error: " + errorMsg.replace("Gemini API error: ", "");
            } else if (errorMsg.includes("Failed to generate")) {
              errorMsg = "Failed to generate reply: " + errorMsg;
            } else if (errorMsg.includes("Internal server error")) {
              // Already has prefix, keep as is
            } else {
              errorMsg = "Internal server error: " + errorMsg;
            }
          } else if (res.status === 400) {
            if (!errorMsg.includes("Invalid request") && !errorMsg.includes("Email content is required")) {
              errorMsg = "Invalid request: " + errorMsg;
            }
          }
          
          sendResponse({ ok: false, error: errorMsg });
        } else {
          // Success case: backend returns plain text email reply
          if (!text || text.trim().length === 0) {
            console.error("background: empty response from backend");
            sendResponse({ ok: false, error: "Backend returned empty response" });
          } else {
            console.debug(
              "background: success, sending response to content script",
              { responseLength: text.trim().length }
            );
            // Backend returns plain text, send it directly
            sendResponse({ ok: true, text: text.trim() });
          }
        }
      } catch (err) {
        console.error("background fetch error", err);
        let errorMessage = "Network error";
        
        const errMsg = err.message || String(err) || "";
        
        if (errMsg === "Request timeout" || errMsg.includes("timeout")) {
          errorMessage = "Request timed out. Please check if the backend server is running at " + apiUrl;
        } else if (errMsg.includes("Failed to fetch") || 
                   errMsg.includes("net::ERR") || 
                   errMsg.includes("ERR_CONNECTION") ||
                   errMsg.includes("ERR_NAME_NOT_RESOLVED")) {
          errorMessage = "Cannot connect to backend server. Please ensure it's running at " + apiUrl;
        } else if (errMsg.includes("CORS") || errMsg.includes("CORS policy")) {
          errorMessage = "CORS error. Please check backend CORS configuration.";
        } else {
          errorMessage = `Network error: ${errMsg}`;
        }
        
        sendResponse({ ok: false, error: errorMessage });
      }
    })
    .catch((err) => {
      console.error("background: error getting API URL", err);
      sendResponse({
        ok: false,
        error: "Configuration error: " + err.message,
      });
    });

  // Return true to indicate we will send response asynchronously
  return true;
});
