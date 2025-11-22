// content-script.js
// Inject a "Generate AI Reply" button into Gmail compose windows

console.log("SmartMail: Content script loaded");

function createGenerateButton() {
  const btn = document.createElement("button");
  btn.textContent = "Generate AI Reply";
  btn.id = "smartmail-generate-btn";
  btn.setAttribute("aria-label", "Generate AI Reply");
  btn.type = "button";

  // Gmail-like styling
  btn.style.backgroundColor = "#1a73e8";
  btn.style.color = "#fff";
  btn.style.border = "none";
  btn.style.borderRadius = "18px";
  btn.style.padding = "6px 12px";
  btn.style.fontSize = "13px";
  btn.style.fontWeight = "500";
  btn.style.cursor = "pointer";
  btn.style.boxShadow = "0 1px 1px rgba(0,0,0,0.2)";
  btn.style.marginLeft = "8px";
  btn.style.display = "inline-block";
  btn.style.lineHeight = "20px";
  btn.style.zIndex = "10000";
  btn.style.opacity = "0.98";

  return btn;
}

function showToast(message, isError = false) {
  const toast = document.createElement("div");
  toast.className = "smartmail-toast";
  toast.textContent = message;
  toast.style.position = "fixed";
  toast.style.bottom = "20px";
  toast.style.right = "20px";
  toast.style.background = isError
    ? "rgba(220,38,38,0.95)"
    : "rgba(60,64,67,0.95)";
  toast.style.color = "#fff";
  toast.style.padding = "12px 16px";
  toast.style.borderRadius = "8px";
  toast.style.zIndex = "10001";
  toast.style.fontSize = "13px";
  toast.style.boxShadow = "0 2px 6px rgba(0,0,0,0.25)";

  document.body.appendChild(toast);
  console.log("SmartMail: Toast -", message);

  setTimeout(() => {
    if (toast.parentElement) toast.remove();
  }, 4500);
}

function insertGeneratedReply(composeBox, generatedText) {
  try {
    composeBox.focus();
    const selection = window.getSelection();
    let range;

    if (selection && selection.rangeCount > 0) {
      range = selection.getRangeAt(0).cloneRange();
      if (!composeBox.contains(range.commonAncestorContainer)) {
        range.selectNodeContents(composeBox);
        range.collapse(false);
      }
    } else {
      range = document.createRange();
      range.selectNodeContents(composeBox);
      range.collapse(false);
    }

    // Insert as plain text with double newline separator
    const textNode = document.createTextNode("\n\n" + generatedText);
    range.insertNode(textNode);
    range.setStartAfter(textNode);
    range.collapse(true);
    selection.removeAllRanges();
    selection.addRange(range);
    composeBox.focus();

    console.log("SmartMail: Text inserted");
  } catch (e) {
    console.error("SmartMail: Insert error -", e);
    throw e;
  }
}

function callAIAPI(emailContent, tone = "") {
  return new Promise((resolve, reject) => {
    console.log("SmartMail: Calling background via chrome.runtime.sendMessage");

    if (!chrome || !chrome.runtime) {
      console.error("SmartMail: chrome.runtime unavailable");
      reject(new Error("Extension not properly loaded"));
      return;
    }

    try {
      chrome.runtime.sendMessage(
        { type: "generateEmail", emailContent, tone },
        (response) => {
          console.log("SmartMail: Background response received", response);

          if (chrome.runtime.lastError) {
            console.error("SmartMail: runtime error", chrome.runtime.lastError);
            reject(new Error(chrome.runtime.lastError.message));
            return;
          }

          if (!response) {
            reject(new Error("No response from background"));
            return;
          }

          if (response.ok) {
            resolve(response.text);
          } else {
            reject(new Error(response.error || "API error"));
          }
        }
      );
    } catch (err) {
      console.error("SmartMail: sendMessage exception", err);
      reject(err);
    }
  });
}

function setupButtonForCompose(composeBox) {
  if (!composeBox) return;

  const container =
    composeBox.closest("div[role='region']") ||
    composeBox.closest("div[role='dialog']") ||
    composeBox.parentElement;

  if (!container) return;

  if (container.querySelector("#smartmail-generate-btn")) return;

  const btn = createGenerateButton();
  console.log("SmartMail: Setup button for compose");

  btn.addEventListener("click", async (e) => {
    e.preventDefault();
    e.stopPropagation();
    console.log("SmartMail: Button clicked");

    btn.textContent = "Generating...";
    btn.disabled = true;

    try {
      const emailContent = composeBox.innerText.trim();

      if (!emailContent) {
        showToast("Please type something first", true);
        btn.textContent = "Generate AI Reply";
        btn.disabled = false;
        return;
      }

      console.log("SmartMail: Content length:", emailContent.length);
      const reply = await callAIAPI(emailContent);
      console.log("SmartMail: Got reply, length:", reply.length);

      insertGeneratedReply(composeBox, reply);
      btn.textContent = "Generate AI Reply";
      btn.disabled = false;
      showToast("✓ Reply inserted");
    } catch (e) {
      console.error("SmartMail: Error:", e.message);
      showToast("Error: " + (e.message || "Unknown"), true);
      btn.textContent = "Generate AI Reply";
      btn.disabled = false;
    }
  });

  const sendButton =
    container.querySelector('div[aria-label*="Send"]') ||
    container.querySelector('button[aria-label*="Send"]');

  if (sendButton && sendButton.parentElement) {
    console.log("SmartMail: Inserting near Send button");
    sendButton.parentElement.insertBefore(btn, sendButton.nextSibling);
  } else {
    console.log("SmartMail: Appending to container");
    container.style.position = "relative";
    btn.style.position = "absolute";
    btn.style.right = "10px";
    btn.style.bottom = "10px";
    container.appendChild(btn);
  }
}

function scanForComposeBoxes() {
  const boxes = document.querySelectorAll(
    'div[aria-label="Message Body"][contenteditable="true"]'
  );
  console.log("SmartMail: Found", boxes.length, "compose box(es)");

  boxes.forEach((box) => setupButtonForCompose(box));
}

console.log("SmartMail: Initial scan");
scanForComposeBoxes();

const observer = new MutationObserver(() => {
  scanForComposeBoxes();
});

observer.observe(document.body, { childList: true, subtree: true });

console.log("SmartMail: Initialized");
