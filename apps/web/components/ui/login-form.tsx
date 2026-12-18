"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { User, Lock, ArrowRight, LoaderCircle, Eye, EyeOff } from "lucide-react";
import { BrandLogo } from "../../app/brand-logo";

// Vertex shader source code
const vertexSmokeySource = `
  attribute vec4 a_position;
  void main() {
    gl_Position = a_position;
  }
`;

// Fragment shader source code for the smokey background effect
const fragmentSmokeySource = `
precision mediump float;

uniform vec2 iResolution;
uniform float iTime;
uniform vec2 iMouse;
uniform vec3 u_color;

void mainImage(out vec4 fragColor, in vec2 fragCoord){
    vec2 uv = fragCoord / iResolution;
    vec2 centeredUV = (2.0 * fragCoord - iResolution.xy) / min(iResolution.x, iResolution.y);

    float time = iTime * 0.15;

    // Normalize mouse input (0.0 - 1.0) and remap to -1.0 ~ 1.0
    vec2 mouse = iMouse / iResolution;
    vec2 rippleCenter = 2.0 * mouse - 1.0;

    vec2 distortion = centeredUV;
    // Apply distortion for a wavy, smokey effect
    for (float i = 1.0; i < 8.0; i++) {
        distortion.x += 0.5 / i * cos(i * 2.0 * distortion.y + time + rippleCenter.x * 3.1415);
        distortion.y += 0.5 / i * cos(i * 2.0 * distortion.x + time + rippleCenter.y * 3.1415);
    }

    // Create a subtle glowing wave pattern with more black than purple
    float wave = abs(sin(distortion.x + distortion.y + time));
    float glow = smoothstep(0.45, 0.05, wave) * 0.65;

    fragColor = vec4(u_color * glow, 1.0);
}

void main() {
    mainImage(gl_FragColor, gl_FragCoord.xy);
}
`;

type BlurSize = "none" | "sm" | "md" | "lg" | "xl" | "2xl" | "3xl";

interface SmokeyBackgroundProps {
  backdropBlurAmount?: string;
  color?: string;
  className?: string;
}

const blurClassMap: Record<BlurSize, string> = {
  none: "backdrop-blur-none",
  sm: "backdrop-blur-sm",
  md: "backdrop-blur-md",
  lg: "backdrop-blur-lg",
  xl: "backdrop-blur-xl",
  "2xl": "backdrop-blur-2xl",
  "3xl": "backdrop-blur-3xl",
};

/**
 * Interactive WebGL shader background with a smokey purple/violet glow.
 */
export function SmokeyBackground({
  backdropBlurAmount = "sm",
  color = "#6D28D9",
  className = "",
}: SmokeyBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mousePositionRef = useRef({ x: 0, y: 0 });
  const isHoveringRef = useRef(false);

  const hexToRgb = (hex: string): [number, number, number] => {
    const r = parseInt(hex.substring(1, 3), 16) / 255;
    const g = parseInt(hex.substring(3, 5), 16) / 255;
    const b = parseInt(hex.substring(5, 7), 16) / 255;
    return [r, g, b];
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext("webgl");
    if (!gl) {
      return;
    }

    const compileShader = (type: number, source: string): WebGLShader | null => {
      const shader = gl.createShader(type);
      if (!shader) return null;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        gl.deleteShader(shader);
        return null;
      }
      return shader;
    };

    const vertexShader = compileShader(gl.VERTEX_SHADER, vertexSmokeySource);
    const fragmentShader = compileShader(gl.FRAGMENT_SHADER, fragmentSmokeySource);
    if (!vertexShader || !fragmentShader) return;

    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      return;
    }

    gl.useProgram(program);

    const positionBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const positionLocation = gl.getAttribLocation(program, "a_position");
    gl.enableVertexAttribArray(positionLocation);
    gl.vertexAttribPointer(positionLocation, 2, gl.FLOAT, false, 0, 0);

    const iResolutionLocation = gl.getUniformLocation(program, "iResolution");
    const iTimeLocation = gl.getUniformLocation(program, "iTime");
    const iMouseLocation = gl.getUniformLocation(program, "iMouse");
    const uColorLocation = gl.getUniformLocation(program, "u_color");

    const startTime = performance.now();
    const [r, g, b] = hexToRgb(color);
    gl.uniform3f(uColorLocation, r, g, b);

    let width = 1;
    let height = 1;
    let rect = canvas.getBoundingClientRect();
    const syncSize = () => {
      rect = canvas.getBoundingClientRect();
      const nextWidth = Math.max(1, Math.floor(rect.width * 0.4));
      const nextHeight = Math.max(1, Math.floor(rect.height * 0.4));
      width = nextWidth;
      height = nextHeight;
      if (canvas.width !== nextWidth || canvas.height !== nextHeight) {
        canvas.width = nextWidth;
        canvas.height = nextHeight;
      }
      gl.viewport(0, 0, width, height);
    };
    syncSize();
    const resizeObserver = typeof ResizeObserver !== "undefined" ? new ResizeObserver(syncSize) : null;
    resizeObserver?.observe(canvas);
    window.addEventListener("resize", syncSize, { passive: true });

    let animationFrameId = 0;
    let lastDraw = -33;
    const render = (now: number) => {
      if (document.hidden) {
        animationFrameId = 0;
        return;
      }
      if (now - lastDraw >= 33) {
        lastDraw = now;
        const currentTime = Math.max(0, (now - startTime) / 1000);
        gl.uniform2f(iResolutionLocation, width, height);
        gl.uniform1f(iTimeLocation, currentTime);
        gl.uniform2f(
          iMouseLocation,
          isHoveringRef.current ? mousePositionRef.current.x * 0.4 : width / 2,
          isHoveringRef.current ? height - mousePositionRef.current.y * 0.4 : height / 2
        );
        gl.drawArrays(gl.TRIANGLES, 0, 6);
      }
      animationFrameId = requestAnimationFrame(render);
    };

    const handleMouseMove = (event: MouseEvent) => {
      mousePositionRef.current = { x: event.clientX - rect.left, y: event.clientY - rect.top };
    };
    const handleMouseEnter = () => {
      isHoveringRef.current = true;
    };
    const handleMouseLeave = () => {
      isHoveringRef.current = false;
    };
    const handleVisibility = () => {
      if (!document.hidden && !animationFrameId) {
        animationFrameId = requestAnimationFrame(render);
      }
    };

    canvas.addEventListener("mousemove", handleMouseMove, { passive: true });
    canvas.addEventListener("mouseenter", handleMouseEnter, { passive: true });
    canvas.addEventListener("mouseleave", handleMouseLeave, { passive: true });
    document.addEventListener("visibilitychange", handleVisibility);

    animationFrameId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animationFrameId);
      resizeObserver?.disconnect();
      window.removeEventListener("resize", syncSize);
      canvas.removeEventListener("mousemove", handleMouseMove);
      canvas.removeEventListener("mouseenter", handleMouseEnter);
      canvas.removeEventListener("mouseleave", handleMouseLeave);
      document.removeEventListener("visibilitychange", handleVisibility);
      gl.deleteBuffer(positionBuffer);
      gl.deleteProgram(program);
      gl.deleteShader(vertexShader);
      gl.deleteShader(fragmentShader);
    };
  }, [color]);

  const finalBlurClass = blurClassMap[backdropBlurAmount as BlurSize] || blurClassMap["sm"];

  return (
    <div
      className={`absolute inset-0 w-full h-full overflow-hidden ${className}`}
      style={{
        background:
          "radial-gradient(circle at 50% 35%, rgba(109, 40, 217, 0.24), #08080d 70%)",
      }}
    >
      <canvas ref={canvasRef} className="w-full h-full" />
      <div className={`absolute inset-0 ${finalBlurClass}`} />
    </div>
  );
}

/**
 * Glassmorphism login & registration form styled with KnowBack's logo, purple palette, and identity flow.
 */
export function LoginForm() {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [state, setState] = useState<"idle" | "loading" | "error" | "submitted">("idle");
  const [message, setMessage] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  function switchMode(nextMode: "login" | "register") {
    setMode(nextMode);
    setState("idle");
    setMessage("");
    setShowPassword(false);
    setShowConfirmPassword(false);
  }

  async function submitLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "");
    const password = String(form.get("password") ?? "");
    setState("loading");
    setMessage("");

    try {
      const response = await fetch("/api/identity/login", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      if (!response.ok) {
        if (response.status === 401) {
          setMessage("E-mail ou senha inválidos.");
        } else if (response.status === 429) {
          setMessage("Muitas tentativas recentes. Aguarde alguns minutos e tente novamente.");
        } else if (response.status === 403) {
          setMessage("Origem da requisição não autorizada. Verifique o endereço de acesso.");
        } else if (response.status >= 500 || response.status === 404) {
          setMessage("Serviço de autenticação indisponível no momento. Verifique se a API está ativa e configurada.");
        } else {
          setMessage("Não foi possível entrar. Tente novamente mais tarde.");
        }
        setState("error");
        return;
      }

      window.location.assign("/area");
    } catch {
      setMessage("Não foi possível conectar ao serviço. Tente novamente.");
      setState("error");
    }
  }

  async function submitRegister(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const fullName = String(form.get("fullName") ?? "").trim();
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    const confirmPassword = String(form.get("confirmPassword") ?? "");
    const acceptTerms = form.get("acceptTerms") === "on";
    const acceptPrivacy = form.get("acceptPrivacy") === "on";

    if (password !== confirmPassword) {
      setMessage("A confirmação de senha deve ser igual à senha informada.");
      setState("error");
      return;
    }

    setState("loading");
    setMessage("");
    try {
      const response = await fetch("/api/identity/register", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, email, password, confirmPassword, acceptTerms, acceptPrivacy }),
      });

      if (!response.ok) {
        if (response.status === 429) {
          setMessage("Muitas tentativas recentes. Aguarde alguns minutos e tente novamente.");
        } else if (response.status === 400) {
          setMessage("Verifique os dados informados, o comprimento da senha (mín. 12 caracteres) e os aceites obrigatórios.");
        } else if (response.status === 403) {
          setMessage("Origem da requisição não autorizada. Verifique o endereço de acesso.");
        } else if (response.status >= 500 || response.status === 404) {
          setMessage("Serviço de cadastro indisponível no momento. Verifique se a API está ativa e configurada.");
        } else {
          setMessage("Não foi possível concluir o cadastro agora. Tente novamente mais tarde.");
        }
        setState("error");
        return;
      }

      try {
        const loginRes = await fetch("/api/identity/login", {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        });
        if (loginRes.ok) {
          window.location.assign("/area");
          return;
        }
      } catch {
        // Fallback to manual login if auto-login fails.
      }
      setState("submitted");
    } catch {
      setMessage("Não foi possível conectar ao serviço. Tente novamente.");
      setState("error");
    }
  }

  return (
    <div className="w-full max-w-md p-10 space-y-7 bg-[#13101b]/75 backdrop-blur-xl rounded-2xl border border-white/15 shadow-2xl">
      <div className="flex flex-col items-center text-center">
        <Link
          href="/"
          aria-label="Início da KnowBack"
          className="mb-5 inline-flex items-center [&_.brand-logo]:h-12 [&_.brand-logo_img]:h-12 [&_.brand-logo_img]:w-auto [&_.brand-logo-dark]:!block [&_.brand-logo-light]:!hidden"
        >
          <BrandLogo />
        </Link>
        <h1 className="text-2xl font-bold text-[#f7f5ff] tracking-tight">
          {mode === "login" ? "Boas-vindas de volta" : "Criar conta na KnowBack"}
        </h1>
        <p className="mt-1.5 text-sm text-[#bcb8ca]">
          {mode === "login"
            ? "Entre com sua conta KnowBack."
            : "Comece a preservar e revisar o conhecimento da sua empresa."}
        </p>
      </div>

      {state === "submitted" ? (
        <div className="space-y-4 text-center" role="status">
          <p className="text-sm text-emerald-300 bg-emerald-500/15 border border-emerald-400/30 rounded-lg px-4 py-3">
            Conta criada! Você já pode entrar com seu e-mail e senha.
          </p>
          <button
            type="button"
            onClick={() => switchMode("login")}
            className="w-full py-3 px-4 bg-[#7c3aed] hover:bg-[#6d28d9] rounded-xl text-white font-semibold transition-all duration-300 cursor-pointer"
          >
            Ir para login
          </button>
        </div>
      ) : mode === "login" ? (
        <form className="space-y-7" onSubmit={submitLogin}>
          <div className="relative z-0">
            <input
              type="email"
              id="floating_email"
              name="email"
              autoComplete="email"
              spellCheck={false}
              maxLength={254}
              className="block py-2.5 px-0 w-full text-sm text-white bg-transparent border-0 border-b-2 border-white/25 appearance-none focus:outline-none focus:ring-0 focus:border-[#a982ff] peer"
              placeholder=" "
              required
            />
            <label
              htmlFor="floating_email"
              className="absolute text-sm text-[#bcb8ca] duration-300 transform -translate-y-7 scale-75 top-3 z-10 pointer-events-none origin-[0] peer-focus:left-0 peer-focus:text-[#c8b3ff] peer-placeholder-shown:scale-100 peer-placeholder-shown:translate-y-0 peer-focus:scale-75 peer-focus:-translate-y-7"
            >
              <User className="inline-block mr-2 -mt-1 text-[#b69aff]" size={15} />
              E-mail
            </label>
          </div>

          <div className="relative z-0">
            <input
              type={showPassword ? "text" : "password"}
              id="floating_password"
              name="password"
              autoComplete="current-password"
              maxLength={512}
              className="block py-2.5 pr-8 pl-0 w-full text-sm text-white bg-transparent border-0 border-b-2 border-white/25 appearance-none focus:outline-none focus:ring-0 focus:border-[#a982ff] peer"
              placeholder=" "
              required
            />
            <label
              htmlFor="floating_password"
              className="absolute text-sm text-[#bcb8ca] duration-300 transform -translate-y-7 scale-75 top-3 z-10 pointer-events-none origin-[0] peer-focus:left-0 peer-focus:text-[#c8b3ff] peer-placeholder-shown:scale-100 peer-placeholder-shown:translate-y-0 peer-focus:scale-75 peer-focus:-translate-y-7"
            >
              <Lock className="inline-block mr-2 -mt-1 text-[#b69aff]" size={15} />
              Senha
            </label>
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
              className="absolute right-0 top-2.5 bg-transparent border-0 p-0 appearance-none text-[#bcb8ca] hover:text-white transition cursor-pointer"
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>

          <div className="flex items-center justify-between">
            <Link
              href="/recuperar-senha"
              className="inline-flex items-center justify-center px-3.5 py-2 rounded-lg bg-white/5 hover:bg-[#7c3aed]/20 border border-white/15 hover:border-[#a982ff]/50 text-xs !text-[#d7c5ff] hover:!text-white font-medium transition-all duration-200"
            >
              Esqueci minha senha
            </Link>
          </div>

          {message && (
            <p className="text-xs text-red-300 bg-red-500/15 border border-red-400/30 rounded-lg px-3 py-2" role="alert">
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={state === "loading"}
            className="group w-full flex items-center justify-center py-3 px-4 bg-[#7c3aed] hover:bg-[#6d28d9] disabled:opacity-60 rounded-xl text-white font-semibold focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-[#13101b] focus:ring-[#a982ff] transition-all duration-300 cursor-pointer"
          >
            {state === "loading" ? (
              <>
                <LoaderCircle className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                Entrando...
              </>
            ) : (
              <>
                Entrar
                <ArrowRight className="ml-2 h-4 w-4 transform group-hover:translate-x-1 transition-transform" aria-hidden="true" />
              </>
            )}
          </button>
        </form>
      ) : (
        <form className="space-y-6" onSubmit={submitRegister}>
          <div className="relative z-0">
            <input
              type="text"
              id="register_fullName"
              name="fullName"
              autoComplete="name"
              minLength={2}
              maxLength={120}
              className="block py-2.5 px-0 w-full text-sm text-white bg-transparent border-0 border-b-2 border-white/25 appearance-none focus:outline-none focus:ring-0 focus:border-[#a982ff] peer"
              placeholder=" "
              required
            />
            <label
              htmlFor="register_fullName"
              className="absolute text-sm text-[#bcb8ca] duration-300 transform -translate-y-7 scale-75 top-3 z-10 pointer-events-none origin-[0] peer-focus:left-0 peer-focus:text-[#c8b3ff] peer-placeholder-shown:scale-100 peer-placeholder-shown:translate-y-0 peer-focus:scale-75 peer-focus:-translate-y-7"
            >
              <User className="inline-block mr-2 -mt-1 text-[#b69aff]" size={15} />
              Nome completo
            </label>
          </div>

          <div className="relative z-0">
            <input
              type="email"
              id="register_email"
              name="email"
              autoComplete="email"
              spellCheck={false}
              maxLength={254}
              className="block py-2.5 px-0 w-full text-sm text-white bg-transparent border-0 border-b-2 border-white/25 appearance-none focus:outline-none focus:ring-0 focus:border-[#a982ff] peer"
              placeholder=" "
              required
            />
            <label
              htmlFor="register_email"
              className="absolute text-sm text-[#bcb8ca] duration-300 transform -translate-y-7 scale-75 top-3 z-10 pointer-events-none origin-[0] peer-focus:left-0 peer-focus:text-[#c8b3ff] peer-placeholder-shown:scale-100 peer-placeholder-shown:translate-y-0 peer-focus:scale-75 peer-focus:-translate-y-7"
            >
              E-mail
            </label>
          </div>

          <div className="relative z-0">
            <input
              type={showPassword ? "text" : "password"}
              id="register_password"
              name="password"
              autoComplete="new-password"
              minLength={12}
              maxLength={512}
              className="block py-2.5 pr-8 pl-0 w-full text-sm text-white bg-transparent border-0 border-b-2 border-white/25 appearance-none focus:outline-none focus:ring-0 focus:border-[#a982ff] peer"
              placeholder=" "
              required
            />
            <label
              htmlFor="register_password"
              className="absolute text-sm text-[#bcb8ca] duration-300 transform -translate-y-7 scale-75 top-3 z-10 pointer-events-none origin-[0] peer-focus:left-0 peer-focus:text-[#c8b3ff] peer-placeholder-shown:scale-100 peer-placeholder-shown:translate-y-0 peer-focus:scale-75 peer-focus:-translate-y-7"
            >
              <Lock className="inline-block mr-2 -mt-1 text-[#b69aff]" size={15} />
              Senha (mín. 12 caracteres)
            </label>
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
              className="absolute right-0 top-2.5 bg-transparent border-0 p-0 appearance-none text-[#bcb8ca] hover:text-white transition cursor-pointer"
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>

          <div className="relative z-0">
            <input
              type={showConfirmPassword ? "text" : "password"}
              id="register_confirmPassword"
              name="confirmPassword"
              autoComplete="new-password"
              minLength={12}
              maxLength={512}
              className="block py-2.5 pr-8 pl-0 w-full text-sm text-white bg-transparent border-0 border-b-2 border-white/25 appearance-none focus:outline-none focus:ring-0 focus:border-[#a982ff] peer"
              placeholder=" "
              required
            />
            <label
              htmlFor="register_confirmPassword"
              className="absolute text-sm text-[#bcb8ca] duration-300 transform -translate-y-7 scale-75 top-3 z-10 pointer-events-none origin-[0] peer-focus:left-0 peer-focus:text-[#c8b3ff] peer-placeholder-shown:scale-100 peer-placeholder-shown:translate-y-0 peer-focus:scale-75 peer-focus:-translate-y-7"
            >
              Confirmar senha
            </label>
            <button
              type="button"
              onClick={() => setShowConfirmPassword((prev) => !prev)}
              aria-label={showConfirmPassword ? "Ocultar confirmação de senha" : "Mostrar confirmação de senha"}
              className="absolute right-0 top-2.5 bg-transparent border-0 p-0 appearance-none text-[#bcb8ca] hover:text-white transition cursor-pointer"
            >
              {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>

          <div className="space-y-2 text-xs text-[#bcb8ca]">
            <label className="flex items-start gap-2 cursor-pointer">
              <input type="checkbox" name="acceptTerms" required className="mt-0.5 accent-[#7c3aed]" />
              <span>Aceito os Termos de Uso da plataforma.</span>
            </label>
            <label className="flex items-start gap-2 cursor-pointer">
              <input type="checkbox" name="acceptPrivacy" required className="mt-0.5 accent-[#7c3aed]" />
              <span>Li e concordo com a Política de Privacidade.</span>
            </label>
          </div>

          {message && (
            <p className="text-xs text-red-300 bg-red-500/15 border border-red-400/30 rounded-lg px-3 py-2" role="alert">
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={state === "loading"}
            className="group w-full flex items-center justify-center py-3 px-4 bg-[#7c3aed] hover:bg-[#6d28d9] disabled:opacity-60 rounded-xl text-white font-semibold focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-[#13101b] focus:ring-[#a982ff] transition-all duration-300 cursor-pointer"
          >
            {state === "loading" ? (
              <>
                <LoaderCircle className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                Criando conta...
              </>
            ) : (
              <>
                Criar conta
                <ArrowRight className="ml-2 h-4 w-4 transform group-hover:translate-x-1 transition-transform" aria-hidden="true" />
              </>
            )}
          </button>
        </form>
      )}

      <div className="flex items-center justify-between gap-3 pt-4 text-xs border-t border-white/10">
        {mode === "login" ? (
          <button
            type="button"
            onClick={() => switchMode("register")}
            className="inline-flex items-center justify-center px-3.5 py-2 rounded-lg bg-white/5 hover:bg-[#7c3aed]/20 border border-white/10 hover:border-[#a982ff]/50 text-[#d7c5ff] hover:text-white font-medium transition-all duration-200 cursor-pointer"
          >
            Criar conta
          </button>
        ) : (
          <button
            type="button"
            onClick={() => switchMode("login")}
            className="inline-flex items-center justify-center px-3.5 py-2 rounded-lg bg-white/5 hover:bg-[#7c3aed]/20 border border-white/10 hover:border-[#a982ff]/50 text-[#d7c5ff] hover:text-white font-medium transition-all duration-200 cursor-pointer"
          >
            Já tenho conta
          </button>
        )}
        <Link
          href="/"
          className="inline-flex items-center justify-center px-3.5 py-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/25 !text-[#bcb8ca] hover:!text-white font-medium transition-all duration-200"
        >
          Voltar ao início
        </Link>
      </div>
    </div>
  );
}
