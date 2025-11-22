// background.js

// Background service worker for MV3 extension.
// Receives messages from content script and performs network requests
// to the local backend (avoids mixed-content blocking on https pages).

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || message.type !== "generateEmail") {
    console.warn("background: ignoring message with wrong type", message);
    return;
  }

  const { emailContent, tone } = message;
  console.debug("background: received message", {
    emailContentLen: emailContent?.length,
    tone,
  });

  // Ensure emailContent is a string
  if (typeof emailContent !== "string" || !emailContent) {
    console.error("background: emailContent missing or not string");
    sendResponse({
      ok: false,
      error: "emailContent is required and must be a string",
    });
    return;
  }

  console.debug("background: sending request to backend");
  fetch("http://localhost:8080/api/email/generate", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ emailContent, tone }),
  })
    .then(async (res) => {
      const text = await res.text().catch(() => "");
      console.debug("background: backend responded", {
        status: res.status,
        ok: res.ok,
        contentType: res.headers.get("content-type"),
        textSnippet: text && text.substring(0, 250),
      });
      if (!res.ok) {
        const errMsg = `HTTP ${res.status}: ${text || res.statusText}`;
        console.error("background: backend error", errMsg);
        sendResponse({ ok: false, error: errMsg });
      } else if (!text || text.trim().length === 0) {
        console.error("background: empty response from backend");
        sendResponse({ ok: false, error: "Backend returned empty response" });
      } else {
        console.debug(
          "background: success, sending response to content script"
        );
        sendResponse({ ok: true, text });
      }
    })
    .catch((err) => {
      console.error("background fetch error", err.message || err);
      sendResponse({
        ok: false,
        error: `Network error: ${err.message || String(err)}`,
      });
    });

  // Return true to indicate we will send response asynchronously
  return true;
});
