import { createContext, useContext, useEffect, useState } from "react";
import { API, token } from "../services/api";
import { useAuth } from "./AuthContext";

const FacilityContext = createContext({ status: null, connected: false });

/** Live parking status pushed by the backend over a WebSocket. */
export function FacilityProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const [status, setStatus] = useState(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) return undefined;
    let socket;
    let timer;
    let closed = false;
    function open() {
      socket = new WebSocket(`${API.replace(/^http/, "ws")}/ws`);
      socket.onopen = () => socket.send(token());
      socket.onmessage = (event) => {
        setStatus(JSON.parse(event.data));
        setConnected(true);
      };
      socket.onclose = () => {
        setConnected(false);
        if (!closed) timer = window.setTimeout(open, 3000);
      };
    }
    open();
    return () => {
      closed = true;
      window.clearTimeout(timer);
      socket.close();
      setStatus(null);
    };
  }, [isAuthenticated]);

  return <FacilityContext.Provider value={{ status, connected }}>{children}</FacilityContext.Provider>;
}

export const useFacility = () => useContext(FacilityContext);
