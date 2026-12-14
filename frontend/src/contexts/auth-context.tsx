import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User as FirebaseUser,
} from "firebase/auth";

import { auth } from "../lib/firebase";
import { createFirebaseSession } from "../features/auth/api/auth.api";
import type {
  AuthUser,
  LoginPayload,
} from "../features/auth/types/auth.types";

interface AuthContextValue {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (payload: LoginPayload) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

async function establishSession(firebaseUser: FirebaseUser): Promise<AuthUser> {
  await firebaseUser.reload();

  const currentUser = auth.currentUser ?? firebaseUser;

  if (!currentUser.emailVerified) {
    throw new Error(
      "Please verify your email address before signing in. Check your inbox for the verification link.",
    );
  }

  const token = await currentUser.getIdToken();

  const response = await createFirebaseSession(
    token,
    currentUser.displayName ?? undefined,
  );

  return response.user;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    let authStateVersion = 0;

    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      const version = ++authStateVersion;

      void (async () => {
        try {
          if (!firebaseUser) {
            if (active && version === authStateVersion) {
              setUser(null);
            }
            return;
          }

          const currentUser = await establishSession(firebaseUser);

          if (active && version === authStateVersion) {
            setUser(currentUser);
          }
        } catch {
          if (active && version === authStateVersion) {
            setUser(null);
          }
        } finally {
          if (active && version === authStateVersion) {
            setIsLoading(false);
          }
        }
      })();
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const login = useCallback(async (payload: LoginPayload) => {
    const credential = await signInWithEmailAndPassword(
      auth,
      payload.email,
      payload.password,
    );

    const authenticatedUser = await establishSession(credential.user);
    setUser(authenticatedUser);
  }, []);

  const loginWithGoogle = useCallback(async () => {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });

    const credential = await signInWithPopup(auth, provider);
    const authenticatedUser = await establishSession(credential.user);

    setUser(authenticatedUser);
  }, []);

  const logout = useCallback(async () => {
    await signOut(auth);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        isLoading,
        login,
        loginWithGoogle,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return context;
}
