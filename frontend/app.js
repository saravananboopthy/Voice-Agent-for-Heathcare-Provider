document.addEventListener('DOMContentLoaded', () => {
    const micBtn = document.getElementById('mic-btn');
    const micStatus = document.getElementById('mic-status');
    const chatConsole = document.getElementById('chat-console');
    const textInput = document.getElementById('text-input');
    const sendBtn = document.getElementById('send-btn');
    const nlpData = document.getElementById('nlp-data');
    const valIntent = document.getElementById('val-intent');

    let recognition = null;
    let isRecording = false;
    let synth = window.speechSynthesis;

    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        recognition = new SpeechRecognition();
        recognition.continuous = false;
        recognition.interimResults = false;
        recognition.lang = 'en-US';

        recognition.onstart = () => {
            isRecording = true;
            micBtn.classList.add('recording');
            micStatus.textContent = "Listening...";
            micStatus.classList.add('recording');
        };

        recognition.onresult = (event) => {
            const transcript = event.results[0][0].transcript;
            addMessage(transcript, 'user');
            processTextOnServer(transcript);
        };

        recognition.onerror = (event) => {
            console.error("Speech Recognition Error:", event.error);
            micStatus.textContent = "Error: " + event.error;
            stopRecording();
        };

        recognition.onend = () => {
            stopRecording();
        };
    } else {
        micStatus.textContent = "Voice recognition not supported in this browser. Please use text input.";
        micBtn.disabled = true;
        micBtn.style.opacity = '0.5';
    }

    micBtn.addEventListener('click', () => {
        if (!recognition) return;
        if (isRecording) {
            recognition.stop();
        } else {
            micStatus.textContent = "Initializing microphone...";
            recognition.start();
        }
    });

    sendBtn.addEventListener('click', () => {
        const text = textInput.value.trim();
        if (text) {
            addMessage(text, 'user');
            processTextOnServer(text);
            textInput.value = '';
        }
    });

    textInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            sendBtn.click();
        }
    });

    function stopRecording() {
        isRecording = false;
        micBtn.classList.remove('recording');
        micStatus.textContent = "Press to speak";
        micStatus.classList.remove('recording');
    }

    function addMessage(text, sender) {
        const msgDiv = document.createElement('div');
        msgDiv.className = `message ${sender}`;
        
        let iconHtml = sender === 'system' 
            ? '<i class="fa-solid fa-robot"></i>' 
            : '<i class="fa-solid fa-user-doctor"></i>';
        
        msgDiv.innerHTML = `
            <div class="avatar">${iconHtml}</div>
            <div class="text">${escapeHtml(text)}</div>
        `;
        chatConsole.appendChild(msgDiv);
        chatConsole.scrollTop = chatConsole.scrollHeight;
        
        if (sender === 'system') {
            speak(text);
        }
    }

    function escapeHtml(unsafe) {
        return unsafe.replace(/&/g, "&amp;")
                     .replace(/</g, "&lt;")
                     .replace(/>/g, "&gt;");
    }

    function speak(text) {
        if (synth.speaking) {
            // Wait for existing speech to end, or cancel depending on preference
            // We'll cancel here for snappiness
            synth.cancel();
        }
        const utterThis = new SpeechSynthesisUtterance(text);
        
        const voices = synth.getVoices();
        // Look for Google US English or Microsoft Zira/Samantha
        const preferredVoice = voices.find(v => v.name.includes('Google US English') || v.name.includes('Zira') || v.name.includes('Samantha'));
        if (preferredVoice) {
            utterThis.voice = preferredVoice;
        }
        utterThis.pitch = 1.05;
        utterThis.rate = 1.0;
        synth.speak(utterThis);
    }
    
    // Force load voices
    if (speechSynthesis.onvoiceschanged !== undefined) {
        speechSynthesis.onvoiceschanged = () => {};
    }

    async function processTextOnServer(text) {
        valIntent.textContent = 'Processing...';
        valIntent.style.color = '#fcd34d'; // Yellow processing color
        
        try {
            const response = await fetch('/api/process-text', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ text: text })
            });
            
            if (!response.ok) throw new Error('API request failed');
            
            const data = await response.json();
            
            // Update the Dashboard dynamically
            valIntent.textContent = data.intent;
            valIntent.style.color = '#14b8a6'; // Success teal color
            
            // Clear existing entity items
            const existingEntities = nlpData.querySelectorAll('.dynamic-entity');
            existingEntities.forEach(el => el.remove());
            
            // Populate new entities
            for (const [key, val] of Object.entries(data.entities || {})) {
                if(!val) continue;
                const entityDiv = document.createElement('div');
                entityDiv.className = 'data-item dynamic-entity';
                entityDiv.innerHTML = `
                    <span class="label">${key} <i class="fa-solid fa-check-circle" style="color:var(--accent-color); font-size:10px; margin-left:4px;"></i></span>
                    <span class="value">${escapeHtml(val)}</span>
                `;
                // Brief animation delay for effect
                entityDiv.style.opacity = '0';
                nlpData.appendChild(entityDiv);
                
                setTimeout(() => {
                    entityDiv.style.opacity = '1';
                }, 100);
            }
            
            addMessage(data.system_response, 'system');
            
        } catch (error) {
            console.error(error);
            valIntent.textContent = 'Error';
            valIntent.style.color = '#ef4444';
            addMessage("I'm sorry, the backend system is currently unreachable.", 'system');
        }
    }

    // Add click event logic to example queries
    const exampleItems = document.querySelectorAll('.example-queries li');
    exampleItems.forEach(item => {
        item.addEventListener('click', () => {
            const text = item.textContent.replace(/"/g, ''); // Remove quotes
            addMessage(text, 'user');
            processTextOnServer(text);
        });
    });
});

