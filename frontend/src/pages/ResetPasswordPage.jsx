import { useState, useEffect } from "react";
import axios from "axios";
import { useSearchParams, useNavigate } from "react-router-dom";
import NavigationHud from "../components/ui/NavigationHud.jsx";

export default function ResetPasswordPage() {
    const [searchParams] = useSearchParams();
    const token = searchParams.get("token");
    const [pass, setPass] = useState("");
    const [confirm, setConfirm] = useState("");
    const [status, setStatus] = useState("");
    const navigate = useNavigate();
    const API = "http://localhost:4567";

    // useEffect(() => {
    //     if (!token) navigate("/forgotPassword");
    // }, [token, navigate]);

    const onSubmit = async (e) => {
        e.preventDefault();
        if (pass !== confirm) {
            setStatus("Passwords do not match.");
            return;
        }
        try {
            const resp = await axios.post(`${API}/auth/reset`, {
                token,
                newPassword: pass,
            });
            setStatus(resp.data.message);
            setTimeout(() => navigate("/login"), 3000);
        } catch (err) {
            setStatus(err.response?.data?.error || "Reset failed.");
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
                    Reset Password
                </h2>
                {status && (
                    <div className="mb-4 text-sm text-red-600 dark:text-red-400">
                        {status}
                    </div>
                )}
                <form onSubmit={onSubmit}>
                    <label className="block mb-2 text-gray-700 dark:text-gray-300">
                        New Password
                    </label>
                    <input
                        type="password"
                        required
                        value={pass}
                        onChange={(e) => setPass(e.target.value)}
                        className="w-full p-2 mb-4 border rounded bg-gray-100 dark:bg-gray-700"
                    />
                    <label className="block mb-2 text-gray-700 dark:text-gray-300">
                        Confirm Password
                    </label>
                    <input
                        type="password"
                        required
                        value={confirm}
                        onChange={(e) => setConfirm(e.target.value)}
                        className="w-full p-2 mb-4 border rounded bg-gray-100 dark:bg-gray-700"
                    />
                    <button
                        type="submit"
                        className="w-full py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700"
                    >
                        Reset Password
                    </button>
                </form>
            </div>
        </div>
        </div>
    );
}
