import { createContext, useState, useEffect, useContext } from "react";
import axios from "axios";
import { serverUrl } from "../../config.js";

export const AuthContext = createContext({
    userId: null,
    loaded: false,
    login: () => { },
    logout: () => { },
});

export function AuthProvider({ children }) {
    const [userId, setUserId] = useState(null);
    const [loaded, setLoaded] = useState(false);

    useEffect(() => {
        const loadUserId = async () => {
            try {
                const { data } = await axios.get(`${serverUrl}/auth/status`);
                setUserId(data.userId);
            } catch {
                setUserId(null);
            } finally {
                setLoaded(true);
            }
        };
        loadUserId();
    }, []);

    const login = (id) => setUserId(id);
    const logout = () => {
        axios.get(`${serverUrl}/users/logout`);
        setUserId(null);
    };

    return (
        <AuthContext.Provider value={{ userId, loaded, login, logout }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    return useContext(AuthContext);
}
