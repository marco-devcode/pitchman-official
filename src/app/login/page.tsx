"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuthStore } from '@/store/useAuthStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { FaGoogle } from 'react-icons/fa';

export default function LoginPage() {
  const [isLoginMode, setIsLoginMode] = useState(true);
  const [usernameOrEmail, setUsernameOrEmail] = useState('');
  const [username, setUsername] = useState(''); // Only for registration
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{email?: string, password?: string}>({});
  const { login, signUp, loginWithGoogle, isAuthenticated } = useAuthStore();
  const router = useRouter();
  const { toast } = useToast();

  useEffect(() => {
    if (isAuthenticated) {
      router.push('/');
    }
  }, [isAuthenticated, router]);

  const validatePassword = (pwd: string) => {
    const requirements = [];
    if (pwd.length < 8) requirements.push("almeno 8 caratteri");
    if (!/\d/.test(pwd)) requirements.push("un numero");
    if (!/[!@#$%^&*(),.?":{}|<>]/.test(pwd)) requirements.push("un carattere speciale");
    
    if (requirements.length > 0) {
      return `La password deve contenere: ${requirements.join(", ")}.`;
    }
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    if (isLoginMode) {
      const result = await login(usernameOrEmail, password);
      if (result.success) {
        router.push('/');
      } else {
        // Log dettagliato in console per debug (apertura DevTools)
        console.warn('[Auth] Login fallito:', {
          when: new Date().toISOString(),
          input: usernameOrEmail,
          error: result.error,
        });
        toast({
          variant: "destructive",
          title: "Accesso negato",
          description: result.error || "Username o password errati.",
        });
        setIsLoading(false);
      }
    } else {
      setFieldErrors({});

      const pwdError = validatePassword(password);
      if (pwdError) {
        setFieldErrors({ password: pwdError });
        setIsLoading(false);
        return;
      }

      if (password !== confirmPassword) {
        setFieldErrors({ password: "Le password non coincidono." });
        setIsLoading(false);
        return;
      }

      const result = await signUp(usernameOrEmail, password, username);
      if (result.success) {
        toast({
          title: "Registrazione completata",
          description: "Ti abbiamo inviato un'email di conferma. Clicca sul link per attivare il tuo account.",
        });
        setIsLoginMode(true);
        setPassword('');
        setConfirmPassword('');
        setUsername('');
        setIsLoading(false);
      } else {
        console.warn('[Auth] SignUp fallito:', {
          when: new Date().toISOString(),
          input: usernameOrEmail,
          error: result.error,
        });
        // If error is related to existing account, show it under the email field
        if (result.error?.toLowerCase().includes("registrato") || result.error?.toLowerCase().includes("login")) {
          setFieldErrors({ email: result.error });
        } else {
          toast({
            variant: "destructive",
            title: "Errore Registrazione",
            description: result.error || "Errore durante la creazione dell'account.",
          });
        }
        setIsLoading(false);
      }
    }
  };

  const handleGoogleLogin = async () => {
    // Il bottone resta SEMPRE cliccabile (mai disabled, mai cambio testo).
    // Se l'utente chiude il popup senza scegliere account, Firebase rigetta
    // con 'auth/popup-closed-by-user': lo ignoriamo silenziosamente (best
    // practice Firebase) cosi' l'utente puo' riprovare subito.
    const result = await loginWithGoogle();
    if (result.success) {
      router.push('/');
    }
    // In caso di errore REALE (non popup chiuso) mostriamo un toast, ma il
    // bottone resta comunque cliccabile per riprovare.
    else if (result.error && !result.error.toLowerCase().includes('chiusa')) {
      console.warn('[Auth] Google login fallito:', {
        when: new Date().toISOString(),
        error: result.error,
        // info utili per debug: dominio corrente e User-Agent
        origin: typeof window !== 'undefined' ? window.location.origin : 'n/a',
        userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'n/a',
      });
      toast({
        variant: "destructive",
        title: "Errore Google Auth",
        description: result.error,
      });
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4 text-foreground font-sans">
      <div className="w-full max-w-[340px] flex flex-col items-center space-y-8">
        {/* Logo Section */}
        <div className="flex flex-col items-center space-y-4">
          <div className="w-48 h-48 relative">
            <img 
              src="/favicon-16x16_light.png" 
              alt="PitchMan Logo" 
              className="w-full h-full object-contain filter drop-shadow-[0_0_15px_rgba(0,128,255,0.3)] dark:hidden" 
            />
            <img 
              src="/favicon-16x16.png" 
              alt="PitchMan Logo" 
              className="w-full h-full object-contain filter drop-shadow-[0_0_15px_rgba(52,211,153,0.3)] hidden dark:block" 
            />
          </div>
          <h1 className="text-4xl font-bold tracking-tight">PitchMan</h1>
          <p className="text-sm text-muted-foreground">{isLoginMode ? "Accedi al tuo account" : "Crea un nuovo account"}</p>
        </div>

        {/* Form Section */}
        <form onSubmit={handleSubmit} className="w-full space-y-4">
          <div className="space-y-3">
            {!isLoginMode && (
              <Input 
                id="username"
                type="text" 
                placeholder="Nome Utente"
                className="h-12 bg-transparent border-primary/30 dark:border-neon-gradient rounded-xl px-4 focus-visible:ring-1 focus-visible:ring-primary dark:focus-visible:ring-0 placeholder:text-muted-foreground/50 transition-all font-sans"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required={!isLoginMode}
              />
            )}
            
            <div>
              <Input 
                id="usernameOrEmail"
                type={isLoginMode ? "text" : "email"}
                placeholder={isLoginMode ? "Username o Email" : "Email"}
                className={`h-12 bg-transparent border-primary/30 dark:border-neon-gradient rounded-xl px-4 focus-visible:ring-1 focus-visible:ring-primary dark:focus-visible:ring-0 placeholder:text-muted-foreground dark:text-muted-foreground/50 transition-all font-sans ${fieldErrors.email ? 'border-red-500 focus-visible:ring-red-500' : ''}`}
                value={usernameOrEmail}
                onChange={(e) => {
                  setUsernameOrEmail(e.target.value);
                  if (fieldErrors.email) setFieldErrors(prev => ({...prev, email: undefined}));
                }}
                required
              />
              {fieldErrors.email && <p className="text-red-500 text-xs mt-1 ml-1">{fieldErrors.email}</p>}
            </div>
            
            <div>
              <Input 
                id="password"
                type="password"
                placeholder="Password"
                className={`h-12 bg-transparent border-primary/30 dark:border-neon-gradient rounded-xl px-4 focus-visible:ring-1 focus-visible:ring-primary dark:focus-visible:ring-0 placeholder:text-muted-foreground dark:text-muted-foreground/50 transition-all ${fieldErrors.password && !isLoginMode ? 'border-red-500 focus-visible:ring-red-500' : ''}`}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (fieldErrors.password) setFieldErrors(prev => ({...prev, password: undefined}));
                }}
                required
              />
              {fieldErrors.password && !isLoginMode && <p className="text-red-500 text-[10px] mt-1 ml-1 leading-tight">{fieldErrors.password}</p>}
            </div>
            
            {!isLoginMode && (
              <div>
                <Input 
                  id="confirmPassword"
                  type="password"
                  placeholder="Conferma Password"
                  className={`h-12 bg-transparent border-primary/30 dark:border-neon-gradient rounded-xl px-4 focus-visible:ring-1 focus-visible:ring-primary dark:focus-visible:ring-0 placeholder:text-muted-foreground dark:text-muted-foreground/50 transition-all ${fieldErrors.password === "Le password non coincidono." ? 'border-red-500 focus-visible:ring-red-500' : ''}`}
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    if (fieldErrors.password === "Le password non coincidono.") setFieldErrors(prev => ({...prev, password: undefined}));
                  }}
                  required={!isLoginMode}
                />
              </div>
            )}
          </div>

          <div className="space-y-4 pt-2">
            <Button 
              type="submit" 
              className="w-full h-14 bg-primary dark:bg-theme-fill text-white dark:text-theme font-bold text-lg rounded-full shadow-md dark:shadow-none dark:shadow-theme hover:opacity-90 transition-all border-none"
            >
              {isLoginMode ? "ACCEDI" : "REGISTRATI"}
            </Button>
            
            <div className="relative my-4">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-border/50"></div>
              </div>
              <div className="relative flex justify-center text-xs">
                <span className="bg-background px-2 text-muted-foreground">OPPURE</span>
              </div>
            </div>

            <Button 
              type="button" 
              onClick={handleGoogleLogin}
              variant="outline"
              className="w-full h-12 bg-transparent border-primary/30 hover:bg-primary/5 dark:border-neon-gradient dark:hover:bg-white/5 text-foreground dark:text-white hover:text-foreground dark:hover:text-white active:text-foreground dark:active:text-white font-bold rounded-full transition-all flex items-center justify-center gap-2"
            >
              <FaGoogle className="w-5 h-5 text-blue-500" />
              <span>Continua con Google</span>
            </Button>
          </div>
        </form>

        <div className="text-sm text-center">
          <span className="text-muted-foreground">
            {isLoginMode ? "Non hai un account? " : "Hai già un account? "}
          </span>
          <button 
            type="button"
            className="text-foreground dark:text-white font-bold hover:underline"
            onClick={() => {
              setIsLoginMode(!isLoginMode);
              setUsernameOrEmail('');
              setPassword('');
              setConfirmPassword('');
              setUsername('');
              setFieldErrors({});
            }}
          >
            {isLoginMode ? "Registrati" : "Accedi"}
          </button>
        </div>

        <div className="w-full flex flex-col items-center gap-3 pt-1">
          <Link
            href="/landing"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold border border-primary/30 dark:border-brand-green/40 bg-primary/5 dark:bg-brand-green/10 text-foreground dark:text-white hover:bg-primary/10 dark:hover:bg-brand-green/20 transition-all"
          >
            <span>Scopri tutte le funzionalità di PitchMan</span>
            <span aria-hidden="true">→</span>
          </Link>

          <div className="text-xs text-center text-muted-foreground space-x-2">
            <Link href="/landing" className="hover:underline hover:text-foreground transition-colors">Presentazione</Link>
            <span>&bull;</span>
            <Link href="/privacy" className="hover:underline hover:text-foreground transition-colors">Privacy Policy</Link>
            <span>&bull;</span>
            <Link href="/termini" className="hover:underline hover:text-foreground transition-colors">Termini di servizio</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
