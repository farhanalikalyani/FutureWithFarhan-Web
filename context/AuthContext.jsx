import { createContext, useContext, useEffect, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "../firebase/config";

const AuthContext = createContext({});

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // If Firebase never answers, stop waiting after 5 seconds
    const timer = setTimeout(() => {
      console.log("AUTH: no response from Firebase after 5s");
      setLoading(false);
    }, 5000);

    const unsubscribe = onAuthStateChanged(
      auth,
      (firebaseUser) => {
        console.log("AUTH: state received, user =", firebaseUser ? firebaseUser.email : "none");
        clearTimeout(timer);
        setUser(firebaseUser);
        setLoading(false);
      },
      (error) => {
        console.log("AUTH ERROR:", error.code, error.message);
        clearTimeout(timer);
        setLoading(false);
      }
    );
    return () => {
      clearTimeout(timer);
      unsubscribe();
    };
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);