import { createContext, useContext, useEffect, useRef } from "react";
import { io } from "socket.io-client";
import { serverUrl } from "../config.js";

export const SocketContext = createContext(null);
export const useSocket = () => useContext(SocketContext);
export const SocketProvider = ({ userId, children }) => {
    const socketRef = useRef(null);
  
    useEffect(() => {
       console.log()
      socketRef.current = io(`${serverUrl}`); // is this 5173? 
      if (userId) {
        socketRef.current.emit("register", userId); 
      }
  
      return () => {
        socketRef.current.disconnect();
      };
    }, [userId]);
  
    return (
      <SocketContext.Provider value={socketRef.current}>
        {children}
      </SocketContext.Provider>
    );
  };

// React Hook-usable across many components 
