/* DOM elements */
const chatForm = document.getElementById("chatForm");
const userInput = document.getElementById("userInput");
const chatWindow = document.getElementById("chatWindow");

// 1. Replace this with your actual Cloudflare Worker URL
const WORKER_URL = "https://loreal-chatbot-worker.wilkinsonmp.workers.dev";
function enterSite() {
  const overlay = document.getElementById('login-overlay');
  const mainApp = document.getElementById('main-app');

  // Add the fade-out animation
  overlay.classList.add('fade-out-screen');

  // After 1 second (duration of animation), show the actual app
  setTimeout(() => {
    overlay.style.display = 'none';
    mainApp.style.display = 'block';
    
    // Optional: add a fade-in to the main app
    mainApp.style.animation = "fadeInScale 0.8s ease-out";
  }, 1000);

}
// Add these to your existing script.js

const historyModal = document.getElementById("historyModal");
const historyContent = document.getElementById("historyContent");
const historyBtn = document.getElementById("historyBtn");

// Function to save chat to LocalStorage
function saveToHistory(role, text) {
    let history = JSON.parse(localStorage.getItem("chatHistory")) || [];
    history.push({ role, text, timestamp: new Date().toLocaleString() });
    localStorage.setItem("chatHistory", JSON.stringify(history));
}

// Function to open Modal
historyBtn.onclick = () => {
    const history = JSON.parse(localStorage.getItem("chatHistory")) || [];
    historyModal.style.display = "flex";
    
    if (history.length === 0) {
        historyContent.innerHTML = "<p style='text-align:center; padding:20px;'>No history found.</p>";
    } else {
        historyContent.innerHTML = history.map(item => `
            <div class="history-item">
                <strong>${item.role === 'user' ? 'YOU' : 'AI'} - ${item.timestamp}</strong>
                <p>${item.text.substring(0, 100)}${item.text.length > 100 ? '...' : ''}</p>
            </div>
        `).join('');
    }
};

// Close Modal
function closeHistory() {
    historyModal.style.display = "none";
}

// Clear History
function clearHistory() {
    localStorage.removeItem("chatHistory");
    closeHistory();
}

// Update your existing chatForm event listener to include saving:
chatForm.addEventListener("submit", async (e) => {
    // ... existing code ...
    const userText = userInput.value;
    saveToHistory("user", userText); // <--- ADD THIS

    // ... inside your 'try' block, after getting aiText ...
    const aiText = data.choices[0].message.content;
    saveToHistory("ai", aiText); // <--- ADD THIS
    // ... rest of code ...
});

// Close modal if clicking outside the card
window.onclick = (event) => {
    if (event.target == historyModal) {
        closeHistory();
    }
};
// Set initial message
chatWindow.textContent = "👋 Hello! How can I help you today?";

/* Handle form submit */
chatForm.addEventListener("submit", async (e) => {
  // Prevent the page from refreshing when the form is submitted
  e.preventDefault();

  // Get what the user typed
  const userText = userInput.value;

  // Clear the input field for the next message
  userInput.value = "";

  // 2. Add the user's message to the chat window using a template literal
  chatWindow.innerHTML += `
    <div class="msg user">
      <strong>You:</strong> ${userText}
    </div>
  `;

  // Scroll to the bottom so we see the latest message
  chatWindow.scrollTop = chatWindow.scrollHeight;

  // Show a loading message
  const loadingMsg = document.createElement("div");
  loadingMsg.className = "msg ai";
  loadingMsg.textContent = "AI is thinking...";
  chatWindow.appendChild(loadingMsg);

  try {
    // 3. Make the request to your Cloudflare Worker
    const response = await fetch(WORKER_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      // We send the 'messages' array that the Worker expects
      body: JSON.stringify({
        messages: [
          {
            role: "system",
            content: "You are a L'Oréal beauty assistant. Provide helpful information on L'Oréal makeup, skincare, haircare, fragrances, and personalized beauty routines. Politely refuse to answer questions unrelated to beauty topics and L'Oréal products."
          },
          { role: "user", content: userText }
        ],
      }),
    });

    // 4. Parse the response from the Worker
    const data = await response.json();

    // Check if there's an error in the response
    if (data.error) {
      throw new Error(data.error);
    }

    // Remove the "thinking" message
    chatWindow.removeChild(loadingMsg);

    // 5. Get the text from the OpenAI response structure
    const aiText = data.choices[0].message.content;

    // Add the AI response to the chat window
    chatWindow.innerHTML += `
      <div class="msg ai">
        <strong>AI:</strong> ${aiText}
      </div>
    `;

    // Scroll again to show the AI response
    chatWindow.scrollTop = chatWindow.scrollHeight;
  } catch (error) {
    console.error("Error:", error);
    loadingMsg.textContent = `Error: ${error.message}`;
  }
});
