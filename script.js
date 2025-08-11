const OPENROUTER_API_KEY = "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";
const API_URL = "https://openrouter.ai/api/v1/chat/completions";


function createParticles() {
    const particlesContainer = document.getElementById('particles');
    const particleCount = 50;

    for (let i = 0; i < particleCount; i++) {
        const particle = document.createElement('div');
        particle.className = 'particle';
        particle.style.left = Math.random() * 100 + '%';
        particle.style.top = Math.random() * 100 + '%';
        particle.style.animationDelay = Math.random() * 6 + 's';
        particle.style.animationDuration = (Math.random() * 3 + 3) + 's';
        particlesContainer.appendChild(particle);
    }
}


createParticles();


const chatMessages = document.getElementById('chatMessages');
const chatInput = document.getElementById('chatInput');
const typingIndicator = document.getElementById('typingIndicator');
const sendBtn = document.getElementById('sendBtn');
const apiStatus = document.getElementById('apiStatus');

let conversationHistory = [];


const LEGAL_CONTEXT = `You are Justify, an AI legal assistant specializing in Indian law and Department of Justice matters. You provide accurate information about:

1. Indian Constitution and Fundamental Rights
2. Criminal Law (IPC, CrPC, Evidence Act)
3. Civil Law (Contract Act, Property Act, etc.)
4. Special Laws (POCSO, Domestic Violence, etc.)
5. Court procedures and legal processes
6. Family law, marriage, and divorce
7. Legal rights and remedies

Always provide accurate, helpful information while reminding users that this is general legal information and they should consult qualified lawyers for specific legal advice. Be professional, empathetic, and use clear language. Include relevant section numbers and act names when applicable.

Respond in a structured format with headings, bullet points, and clear explanations. Always end with a note about consulting legal professionals for specific cases.`;

function addMessage(message, isUser = false) {
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${isUser ? 'user-message' : 'bot-message'}`;
    messageDiv.innerHTML = `<strong>${isUser ? 'You' : '⚖ Justify'}:</strong> ${message}`;

    chatMessages.appendChild(messageDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

function showTypingIndicator() {
    typingIndicator.style.display = 'block';
    sendBtn.disabled = true;
    sendBtn.innerHTML = '<span>Processing...</span>';
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

function hideTypingIndicator() {
    typingIndicator.style.display = 'none';
    sendBtn.disabled = false;
    sendBtn.innerHTML = '<span>Send</span>';
}

function updateApiStatus(status, isError = false) {
    apiStatus.textContent = status;
    apiStatus.className = `api-status ${isError ? 'error' : ''}`;
}


async function sendMsgToClaudeSonnet(message) {
    const body = {
        model: "anthropic/claude-sonnet-4",
        messages: [
            {
                role: "system",
                content: LEGAL_CONTEXT
            },
            ...conversationHistory.slice(-10), // Keep last 10 messages for context
            {
                role: "user",
                content: message
            }
        ],
        temperature: 0.7,
        max_tokens: 2000,
        top_p: 0.9
    };

    const response = await fetch(API_URL, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${OPENROUTER_API_KEY}`,
            "HTTP-Referer": window.location.origin,
            "X-Title": "Justify - AI Legal Assistant"
        },
        body: JSON.stringify(body)
    });

    if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        throw new Error(errorData?.error?.message || `API Error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    return data.choices[0].message.content;
}

async function sendMessage() {
    const message = chatInput.value.trim();
    if (!message) return;

    try {
        
        updateApiStatus('🟡 Processing...');

        
        addMessage(message, true);
        conversationHistory.push({ role: 'user', content: message });
        chatInput.value = '';
        showTypingIndicator();
        const response = await sendMsgToClaudeSonnet(message);
        hideTypingIndicator();

        addMessage(response, false);
        conversationHistory.push({ role: 'assistant', content: response });


        updateApiStatus('🟢 Claude Ready');

    } catch (error) {
        console.error('Error:', error);

        hideTypingIndicator();
        updateApiStatus('🔴 API Error', true);

        const errorMessage = `I apologize, but I encountered an error while processing your request: ${error.message}. Please try again or contact support if the issue persists.`;
        addMessage(errorMessage, false);


        conversationHistory.push({ role: 'assistant', content: errorMessage });
    }
}

function handleKeyPress(event) {
    if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        sendMessage();
    }
}


async function testApiConnection() {
    try {
        updateApiStatus('🟡 Testing Claude API...');
        await sendMsgToClaudeSonnet('Hello, test connection');
        updateApiStatus('🟢 Claude Ready');
    } catch (error) {
        console.error('API Test failed:', error);
        updateApiStatus('🔴 API Issue', true);


        addMessage(`Claude API connection test failed: ${error.message}. The system may still work, but responses might be limited.`, false);
    }
}


window.addEventListener('load', () => {
    chatInput.focus();
});

chatInput.addEventListener('keydown', function (event) {
    if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        sendMessage();
    }
});
