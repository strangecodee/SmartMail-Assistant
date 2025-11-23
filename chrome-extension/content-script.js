// content-script.js
// Inject a "Generate AI Reply" button into Gmail compose windows

console.log("SmartMail: Content script loaded");

// Configuration
const CONFIG = {
  retryAttempts: 2,
  retryDelay: 1000,
  buttonId: "smartmail-generate-btn",
  toastDuration: 4500,
};

function createGenerateButton() {
  const btn = document.createElement("button");
  btn.id = CONFIG.buttonId;
  btn.setAttribute("aria-label", "Generate AI Reply - Reads the email and generates a reply");
  btn.type = "button";
  btn.className = "smartmail-button";
  btn.title = "Reads the email you're replying to and generates an AI-powered reply";

  // Create button content with icon and text
  const buttonContent = document.createElement("span");
  buttonContent.className = "smartmail-button-content";
  buttonContent.innerHTML = `
    <svg class="smartmail-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M12 2L2 7L12 12L22 7L12 2Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M2 17L12 22L22 17" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M2 12L12 17L22 12" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>
    <span class="smartmail-button-text">Generate AI Reply</span>
  `;
  btn.appendChild(buttonContent);

  // Create loading spinner (hidden by default)
  const spinner = document.createElement("span");
  spinner.className = "smartmail-spinner";
  spinner.innerHTML = `
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-dasharray="31.416" stroke-dashoffset="31.416" opacity="0.3"/>
      <circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-dasharray="31.416" stroke-dashoffset="23.562">
        <animateTransform attributeName="transform" type="rotate" values="0 12 12;360 12 12" dur="1s" repeatCount="indefinite"/>
      </circle>
    </svg>
  `;
  spinner.style.display = "none";
  btn.appendChild(spinner);

  // Enhanced Gmail-like styling
  btn.style.backgroundColor = "#1a73e8";
  btn.style.color = "#fff";
  btn.style.border = "none";
  btn.style.borderRadius = "20px";
  btn.style.padding = "8px 16px";
  btn.style.fontSize = "14px";
  btn.style.fontWeight = "500";
  btn.style.cursor = "pointer";
  btn.style.boxShadow = "0 1px 3px rgba(0,0,0,0.12), 0 1px 2px rgba(0,0,0,0.24)";
  btn.style.marginLeft = "8px";
  btn.style.display = "inline-flex";
  btn.style.alignItems = "center";
  btn.style.gap = "6px";
  btn.style.lineHeight = "20px";
  btn.style.zIndex = "10000";
  btn.style.opacity = "1";
  btn.style.transition = "all 0.2s cubic-bezier(0.4, 0, 0.2, 1)";
  btn.style.fontFamily = "'Google Sans', Roboto, Arial, sans-serif";
  btn.style.userSelect = "none";
  btn.style.outline = "none";

  // Icon styling
  const icon = btn.querySelector(".smartmail-icon");
  if (icon) {
    icon.style.width = "16px";
    icon.style.height = "16px";
    icon.style.display = "inline-block";
    icon.style.verticalAlign = "middle";
    icon.style.transition = "transform 0.2s";
  }

  // Button content and text styling
  buttonContent.style.display = "flex";
  buttonContent.style.alignItems = "center";
  buttonContent.style.gap = "6px";
  
  const buttonText = btn.querySelector(".smartmail-button-text");
  if (buttonText) {
    buttonText.style.display = "inline-block";
  }

  // Hover effect with smooth transition
  btn.addEventListener("mouseenter", () => {
    if (!btn.disabled) {
      btn.style.backgroundColor = "#1557b0";
      btn.style.boxShadow = "0 2px 6px rgba(0,0,0,0.15), 0 1px 3px rgba(0,0,0,0.2)";
      btn.style.transform = "translateY(-1px)";
      if (icon) {
        icon.style.transform = "scale(1.1)";
      }
    }
  });
  
  btn.addEventListener("mouseleave", () => {
    if (!btn.disabled) {
      btn.style.backgroundColor = "#1a73e8";
      btn.style.boxShadow = "0 1px 3px rgba(0,0,0,0.12), 0 1px 2px rgba(0,0,0,0.24)";
      btn.style.transform = "translateY(0)";
      if (icon) {
        icon.style.transform = "scale(1)";
      }
    }
  });

  // Active/press effect
  btn.addEventListener("mousedown", () => {
    if (!btn.disabled) {
      btn.style.transform = "translateY(0)";
      btn.style.boxShadow = "0 1px 2px rgba(0,0,0,0.2)";
    }
  });

  btn.addEventListener("mouseup", () => {
    if (!btn.disabled) {
      btn.style.transform = "translateY(-1px)";
      btn.style.boxShadow = "0 2px 6px rgba(0,0,0,0.15), 0 1px 3px rgba(0,0,0,0.2)";
    }
  });

  // Helper function to update button state
  btn.updateButtonState = function(isDisabled, text = null) {
    if (isDisabled) {
      btn.disabled = true;
      btn.style.opacity = "0.7";
      btn.style.cursor = "wait";
      btn.style.pointerEvents = "none";
      const content = btn.querySelector(".smartmail-button-content");
      const spinnerEl = btn.querySelector(".smartmail-spinner");
      if (content) content.style.display = "none";
      if (spinnerEl) spinnerEl.style.display = "inline-block";
      if (text && buttonText) {
        buttonText.textContent = text;
      }
    } else {
      btn.disabled = false;
      btn.style.opacity = "1";
      btn.style.cursor = "pointer";
      btn.style.pointerEvents = "auto";
      const content = btn.querySelector(".smartmail-button-content");
      const spinnerEl = btn.querySelector(".smartmail-spinner");
      if (content) content.style.display = "flex";
      if (spinnerEl) spinnerEl.style.display = "none";
      if (text && buttonText) {
        buttonText.textContent = text;
      }
    }
  };

  return btn;
}

function showToast(message, isError = false) {
  // Remove existing toasts
  const existingToasts = document.querySelectorAll(".smartmail-toast");
  existingToasts.forEach((toast) => toast.remove());

  // Remove emojis from message
  const cleanMessage = message.replace(/[🤖✨❌✓]/g, '').trim();

  // Ensure styles are added
  if (!document.getElementById("smartmail-styles")) {
    const style = document.createElement("style");
    style.id = "smartmail-styles";
    style.textContent = `
      @keyframes slideInUp {
        from {
          transform: translateY(100%);
          opacity: 0;
        }
        to {
          transform: translateY(0);
          opacity: 1;
        }
      }
      @keyframes slideOutDown {
        from {
          transform: translateY(0);
          opacity: 1;
        }
        to {
          transform: translateY(100%);
          opacity: 0;
        }
      }
      .smartmail-toast {
        animation: slideInUp 0.3s cubic-bezier(0.2, 0, 0, 1);
      }
      .smartmail-toast.hiding {
        animation: slideOutDown 0.2s cubic-bezier(0.4, 0, 1, 1);
      }
    `;
    document.head.appendChild(style);
  }

  const toast = document.createElement("div");
  toast.className = "smartmail-toast";
  
  // Create toast content
  const toastContent = document.createElement("div");
  toastContent.style.display = "flex";
  toastContent.style.alignItems = "center";
  toastContent.style.gap = "12px";
  
  // Icon (Google Material Design style)
  const icon = document.createElement("div");
  icon.style.display = "flex";
  icon.style.alignItems = "center";
  icon.style.justifyContent = "center";
  icon.style.width = "20px";
  icon.style.height = "20px";
  icon.style.flexShrink = "0";
  
  if (isError) {
    icon.innerHTML = `
      <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
        <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/>
      </svg>
    `;
    icon.style.color = "#f44336";
  } else {
    icon.innerHTML = `
      <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
        <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/>
      </svg>
    `;
    icon.style.color = "#34a853";
  }
  
  // Message text
  const messageText = document.createElement("span");
  messageText.textContent = cleanMessage;
  messageText.style.flex = "1";
  messageText.style.lineHeight = "20px";
  messageText.style.letterSpacing = "0.25px";
  
  toastContent.appendChild(icon);
  toastContent.appendChild(messageText);
  toast.appendChild(toastContent);

  // Google Material Design styling
  toast.style.position = "fixed";
  toast.style.bottom = "24px";
  toast.style.left = "50%";
  toast.style.transform = "translateX(-50%)";
  toast.style.background = "#323232";
  toast.style.color = "rgba(255, 255, 255, 0.87)";
  toast.style.padding = "14px 16px";
  toast.style.borderRadius = "4px";
  toast.style.zIndex = "10001";
  toast.style.fontSize = "14px";
  toast.style.fontWeight = "400";
  toast.style.boxShadow = "0 3px 5px -1px rgba(0,0,0,.2), 0 6px 10px 0 rgba(0,0,0,.14), 0 1px 18px 0 rgba(0,0,0,.12)";
  toast.style.maxWidth = "568px";
  toast.style.minWidth = "288px";
  toast.style.wordWrap = "break-word";
  toast.style.fontFamily = "Roboto, 'Google Sans', Arial, sans-serif";
  toast.style.cursor = "default";
  toast.style.transition = "transform 0.2s, opacity 0.2s";
  toast.style.display = "flex";
  toast.style.alignItems = "center";

  // Hover effect (subtle)
  toast.addEventListener("mouseenter", () => {
    toast.style.boxShadow = "0 5px 5px -3px rgba(0,0,0,.2), 0 8px 10px 1px rgba(0,0,0,.14), 0 3px 14px 2px rgba(0,0,0,.12)";
  });
  
  toast.addEventListener("mouseleave", () => {
    toast.style.boxShadow = "0 3px 5px -1px rgba(0,0,0,.2), 0 6px 10px 0 rgba(0,0,0,.14), 0 1px 18px 0 rgba(0,0,0,.12)";
  });

  // Click to dismiss
  toast.addEventListener("click", () => {
    toast.classList.add("hiding");
    setTimeout(() => toast.remove(), 200);
  });

  document.body.appendChild(toast);
  console.log("SmartMail: Toast -", cleanMessage);

  // Auto-dismiss
  setTimeout(() => {
    if (toast.parentElement) {
      toast.classList.add("hiding");
      setTimeout(() => {
        if (toast.parentElement) {
          toast.remove();
        }
      }, 200);
    }
  }, CONFIG.toastDuration);
}

function insertGeneratedReply(composeBox, generatedText) {
  try {
    composeBox.focus();
    
    // Method 1: Use execCommand for better Gmail compatibility
    try {
      // Select all existing content
      const range = document.createRange();
      range.selectNodeContents(composeBox);
      const selection = window.getSelection();
      if (selection) {
        selection.removeAllRanges();
        selection.addRange(range);
      }
      
      // Use execCommand to replace content (works well with Gmail)
      document.execCommand('delete', false, null);
      document.execCommand('insertText', false, generatedText);
      
      // Trigger events so Gmail recognizes the change
      const events = ['input', 'keyup', 'change', 'paste'];
      events.forEach(eventType => {
        const event = new Event(eventType, { bubbles: true, cancelable: true });
        composeBox.dispatchEvent(event);
      });
      
      composeBox.focus();
      console.log("SmartMail: Reply inserted using execCommand");
      return true;
    } catch (execError) {
      console.warn("SmartMail: execCommand failed, trying alternative method", execError);
    }
    
    // Method 2: Direct text insertion with proper formatting
    try {
      // Clear existing content
      composeBox.textContent = '';
      
      // Split text into paragraphs and lines
      const paragraphs = generatedText.split(/\n\n+/);
      
      paragraphs.forEach((paragraph, pIndex) => {
        if (paragraph.trim().length === 0) return;
        
        const lines = paragraph.split('\n');
        lines.forEach((line, lIndex) => {
          if (line.trim().length > 0) {
            const textNode = document.createTextNode(line.trim());
            composeBox.appendChild(textNode);
            
            // Add line break if not last line in paragraph
            if (lIndex < lines.length - 1) {
              const br = document.createElement('br');
              composeBox.appendChild(br);
            }
          }
        });
        
        // Add paragraph break (double line break) if not last paragraph
        if (pIndex < paragraphs.length - 1) {
          const br1 = document.createTextNode('\n');
          const br2 = document.createElement('br');
          composeBox.appendChild(br1);
          composeBox.appendChild(br2);
        }
      });
      
      // Move cursor to end
      const range = document.createRange();
      range.selectNodeContents(composeBox);
      range.collapse(false);
      const selection = window.getSelection();
      if (selection) {
        selection.removeAllRanges();
        selection.addRange(range);
      }
      
      composeBox.focus();
      
      // Trigger events
      const events = ['input', 'keyup', 'change'];
      events.forEach(eventType => {
        const event = new Event(eventType, { bubbles: true, cancelable: true });
        composeBox.dispatchEvent(event);
      });
      
      console.log("SmartMail: Reply inserted using DOM manipulation");
      return true;
    } catch (domError) {
      console.warn("SmartMail: DOM manipulation failed, trying simple fallback", domError);
    }
    
    // Method 3: Simple fallback - use innerText
    composeBox.innerText = generatedText;
    composeBox.focus();
    
    // Trigger events
    const inputEvent = new Event("input", { bubbles: true, cancelable: true });
    composeBox.dispatchEvent(inputEvent);
    const changeEvent = new Event("change", { bubbles: true, cancelable: true });
    composeBox.dispatchEvent(changeEvent);
    
    console.log("SmartMail: Reply inserted using fallback method (innerText)");
    return true;
    
  } catch (e) {
    console.error("SmartMail: All insert methods failed -", e);
    throw new Error("Failed to insert text into compose box: " + e.message);
  }
}

// Clean email content - remove noise, signatures, etc.
function cleanEmailContent(content) {
  if (!content || content.trim().length === 0) {
    return content;
  }
  
  let cleaned = content;
  
  // Remove excessive whitespace
  cleaned = cleaned.replace(/\n{3,}/g, '\n\n');
  cleaned = cleaned.replace(/[ \t]+/g, ' '); // Multiple spaces to single
  
  // Remove common email artifacts that might interfere
  // But keep the actual email content
  
  // Remove very long URLs (likely signatures/links)
  cleaned = cleaned.replace(/https?:\/\/[^\s]{50,}/g, '[link]');
  
  // Remove phone number patterns in signatures (but keep in body)
  // Only remove if they appear after "Best regards" or similar
  const closingPattern = /(Best regards|Regards|Sincerely|Thanks|Thank you)[\s\S]{0,200}/i;
  const closingMatch = cleaned.match(closingPattern);
  if (closingMatch) {
    const closingIndex = closingMatch.index + closingMatch[0].length;
    const afterClosing = cleaned.substring(closingIndex);
    // Remove phone patterns, emails, and social links from signature area
    const cleanedAfter = afterClosing
      .replace(/📞[\s\S]*?(?=\n\n|$)/g, '')
      .replace(/📧[\s\S]*?(?=\n\n|$)/g, '')
      .replace(/🌐[\s\S]*?(?=\n\n|$)/g, '')
      .replace(/📲[\s\S]*?(?=\n\n|$)/g, '')
      .replace(/🔗[\s\S]*?(?=\n\n|$)/g, '')
      .replace(/📸[\s\S]*?(?=\n\n|$)/g, '')
      .replace(/📘[\s\S]*?(?=\n\n|$)/g, '')
      .replace(/🐦[\s\S]*?(?=\n\n|$)/g, '')
      .replace(/💼[\s\S]*?(?=\n\n|$)/g, '')
      .replace(/🚀[\s\S]*?(?=\n\n|$)/g, '')
      .replace(/©[\s\S]*?(?=\n\n|$)/g, '')
      .replace(/Description:[\s\S]*?(?=\n\n|$)/gi, '');
    
    cleaned = cleaned.substring(0, closingIndex) + cleanedAfter;
  }
  
  // Limit length but keep important content
  if (cleaned.length > 8000) {
    // Try to keep the beginning (most important part)
    cleaned = cleaned.substring(0, 8000) + "...";
  }
  
  return cleaned.trim();
}

// Extract the original email content from Gmail thread
function extractEmailContent(composeBox) {
  try {
    console.log("SmartMail: Extracting original email content...");
    
    // Find the compose dialog/window to exclude it from search
    const composeDialog = composeBox.closest('[role="dialog"]') || 
                         composeBox.closest('[role="region"]') ||
                         composeBox.closest('[class*="compose"]') ||
                         composeBox.closest('[class*="Compose"]');
    
    let emailMessage = null;
    let emailThread = null;
    
    // Strategy 1: Look for Gmail's quoted email content (most reliable when replying)
    const quotedSelectors = [
      '.gmail_quote',
      '[class*="gmail_quote"]',
      'blockquote.gmail_quote',
      'div[class*="quote"]',
    ];
    
    for (const selector of quotedSelectors) {
      try {
        const quoted = document.querySelector(selector);
        if (quoted && quoted.textContent && quoted.textContent.trim().length > 50) {
          // Make sure it's not in the compose box
          if (!composeDialog || !composeDialog.contains(quoted)) {
            emailMessage = quoted;
            console.log("SmartMail: Found quoted content with selector:", selector);
            break;
          }
        }
      } catch (e) {
        console.warn("SmartMail: Quoted selector failed:", selector);
      }
    }
    
    // Strategy 2: Look for the thread view in the main Gmail interface
    if (!emailMessage) {
      const threadSelectors = [
        '[role="main"] [data-thread-perm-id]',
        '[role="main"] .nH.if',
        '.nH.if', // Gmail thread container
        '[data-thread-perm-id]',
      ];
      
      for (const selector of threadSelectors) {
        try {
          const found = document.querySelector(selector);
          if (found && found !== composeDialog) {
            emailThread = found;
            console.log("SmartMail: Found thread with selector:", selector);
            break;
          }
        } catch (e) {
          console.warn("SmartMail: Thread selector failed:", selector);
        }
      }
      
      // Find the most recent email message in the thread
      if (emailThread) {
        const messageSelectors = [
          '.a3s', // Gmail message body class (most reliable)
          '[role="listitem"] .a3s',
          'div[dir="ltr"].a3s',
          '[class*="message"] .a3s',
        ];
        
        for (const selector of messageSelectors) {
          try {
            const messages = emailThread.querySelectorAll(selector);
            if (messages.length > 0) {
              // Filter to visible messages with substantial content
              const visibleMessages = Array.from(messages).filter(msg => {
                const rect = msg.getBoundingClientRect();
                const text = msg.textContent || "";
                return rect.width > 0 && rect.height > 0 && text.trim().length > 50;
              });
              
              if (visibleMessages.length > 0) {
                // Get the last message (most recent email in thread)
                emailMessage = visibleMessages[visibleMessages.length - 1];
                console.log("SmartMail: Found message in thread with selector:", selector);
                break;
              }
            }
          } catch (e) {
            console.warn("SmartMail: Message selector failed:", selector);
          }
        }
      }
    }
    
    // Strategy 3: Look in main view for email messages (when replying)
    if (!emailMessage) {
      console.log("SmartMail: Looking for email in main view...");
      const mainView = document.querySelector('[role="main"]');
      if (mainView && mainView !== composeDialog) {
        // Look for Gmail message body
        const messages = mainView.querySelectorAll('.a3s, [class*="message"]');
        if (messages.length > 0) {
          const visibleMessages = Array.from(messages).filter(msg => {
            const rect = msg.getBoundingClientRect();
            const text = msg.textContent || "";
            return rect.width > 0 && rect.height > 0 && 
                   text.trim().length > 50 &&
                   (!composeDialog || !composeDialog.contains(msg));
          });
          
          if (visibleMessages.length > 0) {
            // Get the last visible message (most recent)
            emailMessage = visibleMessages[visibleMessages.length - 1];
            console.log("SmartMail: Found message in main view");
          }
        }
      }
    }
    
    // Extract email content
    let emailContent = "";
    let emailSubject = "";
    let emailSender = "";
    
    if (emailMessage) {
      // Extract email body - prefer innerText (preserves line breaks better)
      let rawContent = emailMessage.innerText || emailMessage.textContent || "";
      
      // If content is too short, try getting from child elements
      if (rawContent.trim().length < 50) {
        const textElements = emailMessage.querySelectorAll('div, p, span');
        let combinedText = "";
        for (const el of textElements) {
          const text = el.innerText || el.textContent || "";
          if (text.trim().length > 10) {
            combinedText += text + "\n";
          }
        }
        if (combinedText.length > rawContent.length) {
          rawContent = combinedText;
        }
      }
      
      emailContent = rawContent;
      
      // Try to find subject and sender from the thread or main view
      const searchContainer = emailThread || document.querySelector('[role="main"]');
      if (searchContainer) {
        // Look for subject
        const subjectSelectors = [
          'h2[data-thread-perm-id]',
          '[data-thread-perm-id] h2',
          'h2[class*="subject"]',
          'h2',
        ];
        
        for (const selector of subjectSelectors) {
          try {
            const subjectEl = searchContainer.querySelector(selector);
            if (subjectEl && subjectEl.textContent) {
              emailSubject = subjectEl.textContent.trim();
              if (emailSubject && emailSubject.length > 3) {
                console.log("SmartMail: Found subject:", emailSubject);
                break;
              }
            }
          } catch (e) {}
        }
        
        // Look for sender
        const senderSelectors = [
          'span[email]',
          '[email]',
          '[class*="from"] span',
          '[class*="sender"]',
        ];
        
        for (const selector of senderSelectors) {
          try {
            const senderEl = searchContainer.querySelector(selector);
            if (senderEl && senderEl.textContent) {
              emailSender = senderEl.textContent.trim();
              if (emailSender && (emailSender.includes('@') || emailSender.length > 3)) {
                console.log("SmartMail: Found sender:", emailSender);
                break;
              }
            }
          } catch (e) {}
        }
      }
      
      // Clean up the email content
      emailContent = cleanEmailContent(emailContent);
      
      // Build the full email context
      let fullContent = "";
      
      // Add subject and sender info if available
      if (emailSubject) {
        fullContent += `Subject: ${emailSubject}\n`;
      }
      if (emailSender) {
        fullContent += `From: ${emailSender}\n`;
      }
      
      // Add the main email content
      if (emailContent) {
        const cleanBody = emailContent
          .replace(/\r\n/g, '\n')  // Normalize line endings
          .replace(/\r/g, '\n')     // Handle old Mac line endings
          .replace(/\n{3,}/g, '\n\n') // Max 2 consecutive newlines
          .trim();
        
        if (fullContent) {
          fullContent += `\n${cleanBody}`;
        } else {
          fullContent = cleanBody;
        }
      }
      
      const result = fullContent.trim() || emailContent.trim();
      
      // Detailed logging for debugging
      console.log("SmartMail: === EMAIL EXTRACTION SUMMARY ===");
      console.log("SmartMail: Subject found:", emailSubject || "No");
      console.log("SmartMail: Sender found:", emailSender || "No");
      console.log("SmartMail: Email body length:", emailContent.length);
      console.log("SmartMail: Final content length:", result.length);
      console.log("SmartMail: Content preview (first 300 chars):", result.substring(0, 300));
      
      if (result.length < 10) {
        console.warn("SmartMail: Extracted content is too short");
        throw new Error("Extracted email content is too short. Please make sure you're replying to an email.");
      }
      
      return result;
    }
    
    // Fallback: If we can't find the original email, show error
    console.error("SmartMail: Could not find original email content");
    throw new Error("Could not find the original email. Please make sure you're replying to an email in Gmail.");
    
  } catch (error) {
    console.error("SmartMail: Error extracting email content", error);
    throw error;
  }
}

// Check if extension context is still valid
function isExtensionContextValid() {
  try {
    if (!chrome || !chrome.runtime || !chrome.runtime.id) {
      return false;
    }
    // Try to access runtime - if context is invalidated, this will throw
    return typeof chrome.runtime.sendMessage === 'function';
  } catch (e) {
    return false;
  }
}

function callAIAPI(emailContent, tone = "", retryCount = 0) {
  return new Promise((resolve, reject) => {
    console.log("SmartMail: Calling background via chrome.runtime.sendMessage", {
      attempt: retryCount + 1,
      contentLength: emailContent.length,
    });

    if (!chrome || !chrome.runtime) {
      console.error("SmartMail: chrome.runtime unavailable");
      reject(new Error("Extension not properly loaded. Please reload the page."));
      return;
    }

    // Check if extension context is still valid
    if (!isExtensionContextValid()) {
      const errorMsg = "Extension context invalidated. Please reload the Gmail page (F5) or reload the extension.";
      console.error("SmartMail:", errorMsg);
      reject(new Error(errorMsg));
      return;
    }

    try {
      chrome.runtime.sendMessage(
        { type: "generateEmail", emailContent, tone },
        (response) => {
          console.log("SmartMail: Background response received", response);

          if (chrome.runtime.lastError) {
            const error = chrome.runtime.lastError.message;
            console.error("SmartMail: runtime error", error);
            
            // Handle extension context invalidated error specifically
            if (error.includes("Extension context invalidated") || 
                error.includes("message port closed") ||
                error.includes("receiving end")) {
              const errorMsg = "Extension was reloaded. Please refresh this page (F5) to continue.";
              console.error("SmartMail:", errorMsg);
              reject(new Error(errorMsg));
              return;
            }
            
            // Retry on certain transient errors
            if (retryCount < CONFIG.retryAttempts && 
                (error.includes("message port closed") || error.includes("receiving end"))) {
              console.log(`SmartMail: Retrying (${retryCount + 1}/${CONFIG.retryAttempts})...`);
              setTimeout(() => {
                callAIAPI(emailContent, tone, retryCount + 1)
                  .then(resolve)
                  .catch(reject);
              }, CONFIG.retryDelay * (retryCount + 1));
              return;
            }
            
            reject(new Error(error));
            return;
          }

          if (!response) {
            if (retryCount < CONFIG.retryAttempts) {
              console.log(`SmartMail: No response, retrying (${retryCount + 1}/${CONFIG.retryAttempts})...`);
              setTimeout(() => {
                callAIAPI(emailContent, tone, retryCount + 1)
                  .then(resolve)
                  .catch(reject);
              }, CONFIG.retryDelay * (retryCount + 1));
              return;
            }
            reject(new Error("No response from background script"));
            return;
          }

          if (response.ok) {
            if (!response.text || !response.text.trim()) {
              reject(new Error("Received empty response from API"));
              return;
            }
            resolve(response.text);
          } else {
            reject(new Error(response.error || "API error"));
          }
        }
      );
    } catch (err) {
      console.error("SmartMail: sendMessage exception", err);
      if (retryCount < CONFIG.retryAttempts) {
        console.log(`SmartMail: Exception, retrying (${retryCount + 1}/${CONFIG.retryAttempts})...`);
        setTimeout(() => {
          callAIAPI(emailContent, tone, retryCount + 1)
            .then(resolve)
            .catch(reject);
        }, CONFIG.retryDelay * (retryCount + 1));
      } else {
        reject(err);
      }
    }
  });
}

function setupButtonForCompose(composeBox) {
  if (!composeBox || !composeBox.isConnected) return;

  // Try multiple strategies to find the container
  const container =
    composeBox.closest("div[role='region']") ||
    composeBox.closest("div[role='dialog']") ||
    composeBox.closest('[class*="compose"]') ||
    composeBox.closest('[class*="Compose"]') ||
    composeBox.parentElement;

  if (!container) {
    console.warn("SmartMail: Could not find container for compose box");
    return;
  }

  // Check if button already exists
  if (container.querySelector(`#${CONFIG.buttonId}`)) {
    return;
  }

  const btn = createGenerateButton();
  console.log("SmartMail: Setup button for compose");

  btn.addEventListener("click", async (e) => {
    e.preventDefault();
    e.stopPropagation();
    console.log("SmartMail: Button clicked");

    // Check extension context before proceeding
    if (!isExtensionContextValid()) {
      const errorMsg = "Extension context invalidated. Please refresh Gmail (press F5) to continue.";
      console.error("SmartMail:", errorMsg);
      showToast(errorMsg, true);
      return;
    }

    const buttonText = btn.querySelector(".smartmail-button-text");
    const originalText = buttonText ? buttonText.textContent : "Generate AI Reply";
    
    // Update button to loading state
    if (btn.updateButtonState) {
      btn.updateButtonState(true, "Generating...");
    } else {
      // Fallback if updateButtonState not available
      if (buttonText) buttonText.textContent = "Generating...";
      btn.disabled = true;
      btn.style.opacity = "0.7";
    }

    try {
      // Extract the original email content (not what user is typing)
      let emailContent;
      try {
        emailContent = extractEmailContent(composeBox);
      } catch (extractError) {
        showToast(extractError.message || "Could not read the email. Please make sure you're replying to an email.", true);
        if (btn.updateButtonState) {
          btn.updateButtonState(false, originalText);
        } else {
          if (buttonText) buttonText.textContent = originalText;
          btn.disabled = false;
        }
        return;
      }

      if (!emailContent || emailContent.length < 10) {
        showToast("Could not read the email content. Please make sure you're replying to an email.", true);
        if (btn.updateButtonState) {
          btn.updateButtonState(false, originalText);
        } else {
          if (buttonText) buttonText.textContent = originalText;
          btn.disabled = false;
        }
        return;
      }

      console.log("SmartMail: Extracted email content length:", emailContent.length);
      console.log("SmartMail: Email content preview (first 500 chars):", emailContent.substring(0, 500));
      console.log("SmartMail: Email content preview (last 200 chars):", emailContent.substring(Math.max(0, emailContent.length - 200)));
      
      // Show loading toast with better message
      showToast("Reading email and generating AI reply...", false);
      
      // Log the exact content being sent for debugging
      console.log("SmartMail: === FULL EMAIL CONTENT BEING SENT TO API ===");
      console.log(emailContent);
      console.log("SmartMail: === END OF EMAIL CONTENT ===");
      
      const reply = await callAIAPI(emailContent);
      console.log("SmartMail: Got reply, length:", reply ? reply.length : 0);

      if (!reply || typeof reply !== 'string' || !reply.trim()) {
        throw new Error("Received empty or invalid reply from API");
      }

      // Insert the generated reply into compose box
      try {
        insertGeneratedReply(composeBox, reply.trim());
        showToast("Reply generated and inserted successfully!");
      } catch (insertError) {
        console.error("SmartMail: Failed to insert reply", insertError);
        // Show the reply in a toast so user can copy it manually
        showToast("Reply generated but failed to insert. Check console for details.", true);
        throw new Error("Failed to insert reply: " + insertError.message);
      }
      
      if (btn.updateButtonState) {
        btn.updateButtonState(false, originalText);
      } else {
        if (buttonText) buttonText.textContent = originalText;
        btn.disabled = false;
      }
    } catch (e) {
      console.error("SmartMail: Error:", e);
      
      let errorMessage = e.message || e.toString() || "Unknown error occurred";
      
      // User-friendly error messages
      if (errorMessage.includes("Extension context invalidated") || 
          errorMessage.includes("Extension was reloaded") ||
          errorMessage.includes("refresh this page") ||
          errorMessage.includes("message port closed")) {
        errorMessage = "Extension was reloaded. Please refresh Gmail (press F5) to continue.";
      } else if (errorMessage.includes("timeout") || errorMessage.includes("timed out")) {
        errorMessage = "Request timed out. Please check your backend server is running at http://localhost:8080";
      } else if (errorMessage.includes("Failed to fetch") || 
                 errorMessage.includes("ERR") || 
                 errorMessage.includes("Cannot connect") ||
                 errorMessage.includes("Network error")) {
        errorMessage = "Cannot connect to backend server. Please ensure it's running at http://localhost:8080";
      } else if (errorMessage.includes("Could not find") || 
                 errorMessage.includes("Extracted email content is too short")) {
        errorMessage = "Could not read the email. Please make sure you're replying to an email in Gmail.";
      } else if (errorMessage.includes("Extension not properly loaded")) {
        errorMessage = "Extension not loaded. Please refresh the page (F5).";
      } else if (errorMessage.includes("empty") || errorMessage.includes("Empty response")) {
        errorMessage = "Backend returned empty response. Please check backend logs.";
      } else if (errorMessage.includes("Invalid request") || errorMessage.includes("Email content is required")) {
        errorMessage = "Invalid request. Please try again or check backend configuration.";
      } else if (errorMessage.includes("Internal server error")) {
        errorMessage = "Backend error occurred. Please check backend logs and configuration.";
      }
      
      showToast(errorMessage, true);
      if (btn.updateButtonState) {
        btn.updateButtonState(false, originalText);
      } else {
        if (buttonText) buttonText.textContent = originalText;
        btn.disabled = false;
      }
    }
  });

  // Try multiple strategies to find the send button area
  const sendButtonSelectors = [
    'div[aria-label*="Send"]',
    'button[aria-label*="Send"]',
    '[data-tooltip*="Send"]',
    '[title*="Send"]',
    '[class*="send"]',
    '[class*="Send"]',
    // Gmail specific selectors
    'div[role="button"][aria-label*="Send"]',
    'div[tabindex="0"][aria-label*="Send"]',
  ];
  
  let sendButton = null;
  for (const selector of sendButtonSelectors) {
    sendButton = container.querySelector(selector);
    if (sendButton) {
      console.log("SmartMail: Found send button with selector:", selector);
      break;
    }
  }

  if (sendButton && sendButton.parentElement) {
    try {
      console.log("SmartMail: Inserting near Send button");
      const sendButtonParent = sendButton.parentElement;
      
      // Try to insert after send button, or in the same container
      if (sendButton.nextSibling) {
        sendButtonParent.insertBefore(btn, sendButton.nextSibling);
      } else {
        // Insert after send button
        sendButtonParent.insertBefore(btn, null);
        // Or try to append to the same parent
        if (btn.parentElement !== sendButtonParent) {
          sendButtonParent.appendChild(btn);
        }
      }
      
      // Verify button was inserted
      if (!btn.isConnected) {
        throw new Error("Button not connected after insertion");
      }
      
      console.log("SmartMail: Button successfully inserted near send button");
    } catch (insertError) {
      console.warn("SmartMail: Failed to insert near send button, trying fallback", insertError);
      // Fallback: append to container
      try {
        container.appendChild(btn);
        console.log("SmartMail: Button inserted using fallback method");
      } catch (fallbackError) {
        console.error("SmartMail: All insertion methods failed", fallbackError);
        // Last resort: try to insert at body level with absolute positioning
        btn.style.position = "fixed";
        btn.style.right = "20px";
        btn.style.bottom = "80px";
        document.body.appendChild(btn);
        console.log("SmartMail: Button inserted at body level as last resort");
      }
    }
  } else {
    console.log("SmartMail: Send button not found, appending to container");
    try {
      container.style.position = "relative";
      btn.style.position = "absolute";
      btn.style.right = "10px";
      btn.style.bottom = "10px";
      container.appendChild(btn);
      console.log("SmartMail: Button appended to container");
    } catch (error) {
      console.error("SmartMail: Failed to append to container, trying body", error);
      btn.style.position = "fixed";
      btn.style.right = "20px";
      btn.style.bottom = "80px";
      document.body.appendChild(btn);
    }
  }
}

function scanForComposeBoxes() {
  // Try multiple selectors for Gmail compose boxes (Gmail UI changes frequently)
  const selectors = [
    'div[aria-label="Message Body"][contenteditable="true"]',
    'div[contenteditable="true"][aria-label*="Message"]',
    'div[contenteditable="true"][role="textbox"]',
    'div[contenteditable="true"].Am',
    'div[contenteditable="true"][class*="editable"]',
    // Additional Gmail selectors
    'div[contenteditable="true"][g_editable="true"]',
    'div[contenteditable="true"][aria-label*="body"]',
    'div[contenteditable="true"][aria-label*="Body"]',
  ];

  let boxes = [];
  for (const selector of selectors) {
    try {
      const found = document.querySelectorAll(selector);
      if (found.length > 0) {
        // Filter to only compose boxes (not inbox search boxes, etc.)
        const composeBoxes = Array.from(found).filter(box => {
          // Check if it's likely a compose box (has a parent with compose-related attributes)
          const parent = box.closest('[role="dialog"]') || 
                        box.closest('[role="region"]') ||
                        box.parentElement;
          
          if (!parent) return false;
          
          // Check if parent contains send button or compose indicators
          const hasSendButton = parent.querySelector('[aria-label*="Send"]') ||
                               parent.querySelector('button[aria-label*="Send"]') ||
                               parent.querySelector('[data-tooltip*="Send"]');
          
          const hasComposeIndicator = parent.querySelector('[aria-label*="Compose"]') ||
                                     parent.className.includes('compose') ||
                                     parent.className.includes('Compose');
          
          return hasSendButton || hasComposeIndicator || box.closest('[role="dialog"]') !== null;
        });
        
        if (composeBoxes.length > 0) {
          boxes = composeBoxes;
          console.log("SmartMail: Found compose boxes with selector:", selector);
          break;
        }
      }
    } catch (e) {
      console.warn("SmartMail: Selector failed", selector, e);
    }
  }

  console.log("SmartMail: Found", boxes.length, "compose box(es)");

  boxes.forEach((box) => {
    // Only setup if box is visible and connected to DOM
    if (box.isConnected && (box.offsetParent !== null || box.getBoundingClientRect().width > 0)) {
      setupButtonForCompose(box);
    } else {
      console.log("SmartMail: Skipping compose box (not visible or not connected)", box);
    }
  });
}

// Debounce function to avoid excessive scanning
function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

const debouncedScan = debounce(scanForComposeBoxes, 500);

// Test extension connectivity
function testExtensionConnection() {
  return new Promise((resolve) => {
    if (!chrome || !chrome.runtime) {
      console.error("SmartMail: chrome.runtime not available");
      resolve(false);
      return;
    }

    // Check if extension context is still valid
    if (!isExtensionContextValid()) {
      console.error("SmartMail: Extension context invalidated");
      resolve(false);
      return;
    }

    try {
      chrome.runtime.sendMessage({ type: "getConfig" }, (response) => {
        if (chrome.runtime.lastError) {
          const error = chrome.runtime.lastError.message;
          console.error("SmartMail: Extension connection test failed", error);
          
          // Check for context invalidated error
          if (error.includes("Extension context invalidated") || 
              error.includes("message port closed")) {
            console.error("SmartMail: Extension context invalidated - page needs reload");
          }
          
          resolve(false);
        } else {
          console.log("SmartMail: Extension connection test passed", response);
          resolve(true);
        }
      });
    } catch (e) {
      console.error("SmartMail: Error testing connection", e);
      resolve(false);
    }
  });
}

// Initialize extension
async function initializeExtension() {
  console.log("SmartMail: Starting initialization...");
  
  // Test connection to background script
  const isConnected = await testExtensionConnection();
  if (!isConnected) {
    const errorMsg = "Extension context invalidated. Please refresh this page (press F5) to continue using SmartMail.";
    console.error("SmartMail: WARNING - Cannot connect to background script.", errorMsg);
    showToast(errorMsg, true);
    
    // Show persistent notification
    setTimeout(() => {
      showToast("💡 Tip: If you reloaded the extension, refresh Gmail (F5) to fix this.", false);
    }, 5000);
  } else {
    console.log("SmartMail: Extension connection verified");
  }
  
  // Initial scan
  console.log("SmartMail: Performing initial scan");
  scanForComposeBoxes();
  
  // Use MutationObserver with debouncing to avoid performance issues
  const observer = new MutationObserver((mutations) => {
    // Only scan if there are relevant changes
    const hasRelevantChanges = mutations.some((mutation) => {
      return (
        mutation.addedNodes.length > 0 ||
        mutation.removedNodes.length > 0 ||
        (mutation.type === "attributes" && 
         (mutation.attributeName === "aria-label" || 
          mutation.attributeName === "contenteditable" ||
          mutation.attributeName === "role"))
      );
    });

    if (hasRelevantChanges) {
      debouncedScan();
    }
  });

  // Observe with optimized options
  observer.observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["aria-label", "contenteditable", "role"],
  });

  console.log("SmartMail: Initialized successfully");
}

// Wait for DOM to be ready
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initializeExtension);
} else {
  // DOM is already ready
  initializeExtension();
}
