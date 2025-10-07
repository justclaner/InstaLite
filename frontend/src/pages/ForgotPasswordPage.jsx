import { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import NavigationHud from "../components/ui/NavigationHud.jsx";

export default function ForgotPasswordPage() {
    const [email, setEmail] = useState("");
    const [status, setStatus] = useState("");
    const navigate = useNavigate();
    const API = "http://localhost:4567/";

    const onSubmit = async (e) => {
        e.preventDefault();
        try {
            const resp = await axios.post(`${API}/auth/forgot`, { email });
            setStatus(resp.data.message);
        } catch {
            setStatus("Error sending reset link. Try again later.");
        }
    };

    return (
        <div>
            <div className="mb-[60px]">
                <NavigationHud />
            </div>
            <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900">
                <div className="w-full max-w-md p-6 bg-white dark:bg-gray-800 rounded shadow mt-[-120px]">
                    <h2 className="text-2xl mb-4 text-gray-900 dark:text-gray-100">
                        Forgot Password
                    </h2>
                    {status && (
                        <div className="mb-4 text-sm text-green-600 dark:text-green-400">
                            {status}
                        </div>
                    )}
                    <form onSubmit={onSubmit}>
                        <label className="block mb-2 text-gray-700 dark:text-gray-300">
                            Email
                        </label>
                        <input
                            type="email"
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="w-full p-2 mb-4 border rounded bg-gray-100 dark:bg-gray-700"
                        />
                        <button
                            type="submit"
                            className="w-full py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700"
                        >
                            Send Reset Link
                        </button>
                    </form>
                    <button
                        className="mt-4 text-sm text-indigo-600 hover:underline"
                        onClick={() => navigate("/login")}
                    >
                        Back to Login
                    </button>
                </div>
            </div>
        </div>
    );
}
