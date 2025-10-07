import { useState, useEffect, useRef } from 'react'
import axios from 'axios';
import { useParams, useNavigate } from 'react-router-dom';
import NavigationHud from '../components/ui/NavigationHud.jsx';
import { serverUrl } from "../../config.js";

// Single-dots typing indicator component
const TypingIndicator = () => (
    <div className="message-row message-row-bot">
        <div className="message-content text-gray-500 italic animate-pulse">
            Chatbot is typing...
        </div>
    </div>
);

const Message = ({ sender, text }) => {
    const isUser = sender === "user";
    return (
        <div className={`message-row ${isUser ? "message-row-user" : "message-row-bot"}`}>
            <div className={`message-content ${isUser ? "message-content-user" : ""}`}>
                {text}
            </div>
        </div>
    )
}

const ChatBot = () => {
    const { username } = useParams();
    const navigate = useNavigate();
    const [messages, setMessages] = useState([
        {
            sender: 'chatbot',
            text: 'Hi there! What can I help you with today?'
        }
    ]);
    const [input, setInput] = useState('');
    const [isTyping, setIsTyping] = useState(false);
    const windowRef = useRef(null);

    // auto-scroll to bottom on new messages or typing indicator
    useEffect(() => {
        if (windowRef.current) {
            windowRef.current.scrollTop = windowRef.current.scrollHeight;
        }
    }, [messages, isTyping]);

    const sendMessage = async () => {
        const question = input.trim();
        if (!question) return;

        // add user’s message
        setMessages((prev) => [...prev,
        { sender: 'user', text: question }]);
        setInput("");

        // show typing indicator
        setIsTyping(true);

        try {
            // const token = localStorage.getItem('token');
            // const headers = token ? { Authorization: ``}

            const { data } = await axios.post(
                `${serverUrl}/askChat`,
                { username, question },
                { withCredentials: true });

            console.log(data);
            setMessages((prev) => [
                ...prev,
                { sender: 'chatbot', text: data.answer }]);

        } catch (error) {
            console.error('Chatbot error:', error);
            setMessages(prev => [
                ...prev,
                {
                    sender: 'chatbot',
                    text: 'Sorry, there was an issue. Please try again.'
                },
            ]);
            // If unauthorized, redirect to login
            if (error.response?.status === 401) {
                navigate("/login");
            }

        } finally {
            // hide typing indicator
            setIsTyping(false);
        }
    };

    return (
        <div className="bg-gray-50 dark:bg-gray-900 min-h-screen text-gray-900 dark:text-gray-100">
            {/* Navigation & Title */}
            <div className="mb-[60px]">
                <NavigationHud />
            </div>
            <div className="chat-container px-4">
                <div className="chat-header">LLM Chat</div>

                {/* Message area */}
                <div ref={windowRef} className="chat-window">
                    {messages.map((msg, index) => (
                        <Message key={index} sender={msg.sender} text={msg.text} />
                    ))}
                    {isTyping && <TypingIndicator />}
                </div>

                {/* Input area */}
                <div className="chat-input-container">
                    <input
                        type="text"
                        className="input-text flex-1"
                        placeholder="Ask something..."
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && sendMessage()}
                    />
                    <button onClick={sendMessage} className="btn-primary">
                        Send
                    </button>
                </div>

            </div>
        </div>
    );
}

export default ChatBot;
