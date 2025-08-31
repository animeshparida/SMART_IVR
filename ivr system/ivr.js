const cards = document.querySelectorAll('.card');
const questionSection = document.getElementById('question-section');
const selectedExpertTitle = document.getElementById('selected-expert');
const submitBtn = document.getElementById('submit-btn');
const userQuery = document.getElementById('user-query');
const statusDiv = document.getElementById('status');
const loader = document.getElementById('loader');

// 🎤 Mic Button Setup
let micBtn = document.getElementById('mic-btn');
if (!micBtn) {
  micBtn = document.createElement("button");
  micBtn.id = "mic-btn";
  micBtn.innerHTML = "🎤";
  micBtn.title = "Speak your question";
  userQuery.insertAdjacentElement("afterend", micBtn);
}

let selectedExpert = ''; // Track the selected expert type

// ============================
// Expert Card Selection
// ============================
cards.forEach(card => {
  card.addEventListener('click', () => {
    selectedExpert = card.getAttribute('data-expert'); 
    selectedExpertTitle.textContent = `${card.textContent}`;

    questionSection.classList.remove('hidden');
    setTimeout(() => { questionSection.classList.add('visible'); }, 50);

    statusDiv.textContent = '';
    loader.classList.add('hidden');
  });
});

// ============================
// Browser Speech Recognition
// ============================
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
let recognition;

if (SpeechRecognition) {
  recognition = new SpeechRecognition();
  recognition.lang = "en-US";
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;

  recognition.onstart = () => {
    micBtn.classList.add("recording");
    statusDiv.textContent = "🎙️ Listening...";
  };

  recognition.onend = () => {
    micBtn.classList.remove("recording");
    statusDiv.textContent = "";
  };

  recognition.onresult = (event) => {
    const transcript = event.results[0][0].transcript;
    userQuery.value = transcript; 
  };

  micBtn.addEventListener("click", () => {
    recognition.start();
  });
} else {
  micBtn.style.display = "none";
  console.warn("Speech Recognition not supported in this browser.");
}

// ============================
// Submit Button Click
// ============================
submitBtn.addEventListener('click', async () => {
  const query = userQuery.value.trim();
  if (!query) { 
    alert('Please enter a question!'); 
    return; 
  }

  statusDiv.textContent = '🔄 Processing...';
  loader.classList.remove('hidden');

  try {
    // 🔗 Send request to Python backend
    const response = await fetch('http://localhost:5000/ask', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        expert_type: selectedExpert, 
        query: query
      })
    });

    if (!response.ok) throw new Error(`Server error: ${response.status}`);

    const data = await response.json();
    console.log("Backend response:", data);

    loader.classList.add('hidden');

    // ✅ Display the text response
    statusDiv.textContent = `✅ Answer: ${data.answer}`;

    // 🔊 Play TTS response if available
    if (data.audio_url) {
      const audio = new Audio(data.audio_url);
      audio.play();
    }

  } catch (error) {
    console.error(error);
    loader.classList.add('hidden');
    statusDiv.textContent = '❌ Failed to get response from server!';
  }
});
