import React, { useEffect, useMemo, useRef, useState } from "react";

/**
 * Simulación: Registro de Inscripción en Proyectos de Voluntariado
 * Plataforma de Voluntariado Juvenil — DCU ISO 9241-210 / ISO 9241-11
 *
 * Métricas objetivo:
 * - Tiempo de tarea ≤ 60 s
 * - Tasa de éxito ≥ 95 %
 * - Tasa de error ≤ 0.5 por usuario
 * - Número de clics ≤ 5
 * - Tasa de abandono ≤ 10 % (no medible local en una sola sesión; se marca N/A)
 * - Tiempo de carga ≤ 2 s
 * - Satisfacción ≥ 4/5; Carga cognitiva ≤ 2/5; Frustración ≤ 2/5; Claridad ≥ 4/5; Estética ≥ 5.5/7; Confianza ≥ 85 %
 */

const STORAGE_KEY = "volunteer_signup_draft_v1";

const Step = ({ index, current, children, title }) => {
  const active = current === index;
  return (
    <div style={{ display: active ? "block" : "none" }}>
      <h2 style={{ marginBottom: 8 }}>Paso {index + 1}: {title}</h2>
      {children}
    </div>
  );
};

const Likert = ({ label, min = 1, max = 5, value, onChange, help }) => (
  <div style={{ margin: "8px 0" }}>
    <label style={{ display: "block", fontWeight: 600 }}>{label}</label>
    <input
      type="range"
      min={min}
      max={max}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      style={{ width: "100%" }}
    />
    <small>{help} — Valor: {value}</small>
  </div>
);

export default function VolunteerSignupForm() {
  // Métricas
  const loadStartRef = useRef(performance.now());
  const [loadTimeMs, setLoadTimeMs] = useState(null);
  const [clicks, setClicks] = useState(0);
  const [errors, setErrors] = useState(0);
  const [startedAt, setStartedAt] = useState(Date.now());
  const [finishedAt, setFinishedAt] = useState(null);
  const [success, setSuccess] = useState(false);

  // Métricas cualitativas (auto-reportadas por el usuario en la simulación)
  const [satisfaction, setSatisfaction] = useState(4);   // objetivo ≥ 4/5
  const [cognitiveLoad, setCognitiveLoad] = useState(2); // objetivo ≤ 2/5
  const [frustration, setFrustration] = useState(2);     // objetivo ≤ 2/5
  const [clarity, setClarity] = useState(4);             // objetivo ≥ 4/5
  const [aesthetics, setAesthetics] = useState(6);       // objetivo ≥ 5.5/7
  const [confidencePct, setConfidencePct] = useState(90);// objetivo ≥ 85%

  // Estado UI
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [touched, setTouched] = useState({});
  const [errorMsgs, setErrorMsgs] = useState([]);

  // Datos del formulario
  const [form, setForm] = useState(() => {
    const draft = localStorage.getItem(STORAGE_KEY);
    return draft ? JSON.parse(draft) : {
      name: "",
      email: "",
      career: "",
      projectType: "",
      location: "",
      schedule: "",
      motivation: "",
      agree: false
    };
  });

  // Tiempo de carga
  useEffect(() => {
    const t = performance.now() - loadStartRef.current;
    setLoadTimeMs(Math.round(t));
  }, []);

  // Guardado automático
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(form));
  }, [form]);

  const bumpClicks = () => setClicks((c) => c + 1);

  const onChange = (field, value) => {
    setForm((f) => ({ ...f, [field]: value }));
    setTouched((t) => ({ ...t, [field]: true }));
  };

  // Validación simple
  const validate = () => {
    const msgs = [];
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email || "");
    if (!form.name) msgs.push("Nombre es requerido.");
    if (!emailOk) msgs.push("Email no es válido.");
    if (!form.career) msgs.push("Carrera es requerida.");
    if (!form.projectType) msgs.push("Selecciona un tipo de proyecto.");
    if (!form.location) msgs.push("Ubicación es requerida.");
    if (!form.schedule) msgs.push("Selecciona un horario preferente.");
    if ((form.motivation || "").trim().length < 20) msgs.push("Motivación: mínimo 20 caracteres.");
    if (!form.agree) msgs.push("Debes aceptar los términos y condiciones.");
    setErrorMsgs(msgs);
    setErrors(msgs.length); // para métrica de tasa de error en esta simulación
    return msgs.length === 0;
  };

  const canNext = useMemo(() => {
    if (step === 0) return form.name && form.email && form.career;
    if (step === 1) return form.projectType && form.location && form.schedule && (form.motivation || "").trim().length >= 20;
    if (step === 2) return form.agree;
    return false;
  }, [step, form]);

  const handleNext = () => {
    bumpClicks();
    if (step < 2) {
      setStep((s) => s + 1);
      return;
    }
    // último paso -> enviar
    handleSubmit();
  };

  const handleBack = () => {
    bumpClicks();
    if (step > 0) setStep((s) => s - 1);
  };

  const handleSubmit = async () => {
    bumpClicks();
    setBusy(true);
    const ok = validate();
    // Simular red / confirmación
    await new Promise((r) => setTimeout(r, 400));
    setBusy(false);
    if (ok) {
      setSuccess(true);
      setFinishedAt(Date.now());
      // “limpiar” draft como confirmación exitosa
      localStorage.removeItem(STORAGE_KEY);
    }
  };

  const timeSeconds = useMemo(() => {
    const end = finishedAt ?? Date.now();
    return Math.round((end - startedAt) / 1000);
  }, [startedAt, finishedAt]);

  // Indicador de progreso
  const progressPct = ((step + 1) / 3) * 100;

  // Reglas objetivo
  const goals = {
    timeTask: { value: timeSeconds, pass: timeSeconds <= 60, target: "≤ 60 s" },
    successRate: { value: success ? 100 : 0, pass: success ? 100 >= 95 : false, target: "≥ 95 %" },
    errorRate: { value: errors, pass: errors <= 0.5, target: "≤ 0.5 errores/usuario" },
    clicks: { value: clicks, pass: clicks <= 5, target: "≤ 5 clics" },
    abandon: { value: "N/A (sesión local)", pass: true, target: "≤ 10 %" },
    loadTime: { value: loadTimeMs !== null ? `${loadTimeMs} ms` : "—", pass: loadTimeMs !== null ? loadTimeMs <= 2000 : true, target: "≤ 2000 ms" },
    sat: { value: satisfaction, pass: satisfaction >= 4, target: "≥ 4/5" },
    cog: { value: cognitiveLoad, pass: cognitiveLoad <= 2, target: "≤ 2/5" },
    fru: { value: frustration, pass: frustration <= 2, target: "≤ 2/5" },
    clr: { value: clarity, pass: clarity >= 4, target: "≥ 4/5" },
    aes: { value: aesthetics, pass: aesthetics >= 5.5, target: "≥ 5.5/7" },
    conf: { value: `${confidencePct}%`, pass: confidencePct >= 85, target: "≥ 85 %" },
  };

  return (
    <div style={{ maxWidth: 720, margin: "24px auto", padding: 16, border: "1px solid #e5e7eb", borderRadius: 12 }}>
      <h1 style={{ margin: 0 }}>Registro de Inscripción en Proyectos de Voluntariado</h1>
      <p style={{ color: "#6b7280" }}>Completa los pasos. Tu progreso se guarda automáticamente.</p>

      {/* Indicador de progreso */}
      <div aria-hidden style={{ height: 8, background: "#eef2ff", borderRadius: 999, overflow: "hidden", margin: "12px 0 20px" }}>
        <div style={{ width: `${progressPct}%`, height: "100%", background: "#4f46e5", transition: "width .2s ease" }} />
      </div>

      {/* Errores visibles */}
      {errorMsgs.length > 0 && (
        <div role="alert" style={{ background: "#fef2f2", color: "#991b1b", padding: 12, borderRadius: 8, marginBottom: 12 }}>
          <strong>Por favor, corrige:</strong>
          <ul style={{ margin: "6px 0 0 16px" }}>
            {errorMsgs.map((m, i) => <li key={i}>{m}</li>)}
          </ul>
        </div>
      )}

      {/* PASO 1 */}
      <Step index={0} current={step} title="Datos personales">
        <div style={{ display: "grid", gap: 12 }}>
          <label>
            Nombre completo
            <input
              type="text"
              value={form.name}
              onChange={(e) => onChange("name", e.target.value)}
              onBlur={validate}
              placeholder="Ej. María Fernanda López"
              style={inputStyle}
            />
          </label>
          <label>
            Correo institucional
            <input
              type="email"
              value={form.email}
              onChange={(e) => onChange("email", e.target.value)}
              onBlur={validate}
              placeholder="Ej. maria.lopez@universidad.edu"
              style={inputStyle}
            />
          </label>
          <label>
            Carrera
            <input
              type="text"
              value={form.career}
              onChange={(e) => onChange("career", e.target.value)}
              onBlur={validate}
              placeholder="Ej. Ingeniería Ambiental"
              style={inputStyle}
            />
          </label>
        </div>
      </Step>

      {/* PASO 2 */}
      <Step index={1} current={step} title="Selecciona proyecto">
        <div style={{ display: "grid", gap: 12 }}>
          <label>
            Tipo de proyecto
            <select
              value={form.projectType}
              onChange={(e) => onChange("projectType", e.target.value)}
              onBlur={validate}
              style={inputStyle}
            >
              <option value="">Selecciona…</option>
              <option value="social">Social</option>
              <option value="ambiental">Ambiental</option>
              <option value="educativo">Educativo</option>
            </select>
            <small style={{ color: "#6b7280" }}>Filtra por tus intereses principales.</small>
          </label>

          <label>
            Ubicación
            <input
              type="text"
              value={form.location}
              onChange={(e) => onChange("location", e.target.value)}
              onBlur={validate}
              placeholder="Ej. Campus Manta / Centro Comunitario XX"
              style={inputStyle}
            />
          </label>

          <label>
            Horario disponible
            <select
              value={form.schedule}
              onChange={(e) => onChange("schedule", e.target.value)}
              onBlur={validate}
              style={inputStyle}
            >
              <option value="">Selecciona…</option>
              <option value="manana">Mañana</option>
              <option value="tarde">Tarde</option>
              <option value="finsemana">Fin de semana</option>
            </select>
          </label>

          <label>
            Motivación (mín. 20 caracteres)
            <textarea
              value={form.motivation}
              onChange={(e) => onChange("motivation", e.target.value)}
              onBlur={validate}
              placeholder="Cuenta brevemente por qué deseas participar…"
              rows={4}
              style={{ ...inputStyle, resize: "vertical" }}
            />
          </label>
        </div>
      </Step>

      {/* PASO 3 */}
      <Step index={2} current={step} title="Confirmación">
        <div style={{ background: "#f9fafb", border: "1px solid #e5e7eb", borderRadius: 8, padding: 12, marginBottom: 12 }}>
          <strong>Resumen</strong>
          <ul style={{ margin: "8px 0 0 16px" }}>
            <li><b>Nombre:</b> {form.name || "—"}</li>
            <li><b>Email:</b> {form.email || "—"}</li>
            <li><b>Carrera:</b> {form.career || "—"}</li>
            <li><b>Tipo:</b> {form.projectType || "—"}</li>
            <li><b>Ubicación:</b> {form.location || "—"}</li>
            <li><b>Horario:</b> {form.schedule || "—"}</li>
          </ul>
        </div>

        <label style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <input
            type="checkbox"
            checked={form.agree}
            onChange={(e) => onChange("agree", e.target.checked)}
            onBlur={validate}
          />
          Acepto los términos y condiciones de participación.
        </label>

        {/* Auto-reporte cualitativo (simulación) */}
        <div style={{ marginTop: 12 }}>
          <h3>Autoevaluación rápida (para métricas cualitativas)</h3>
          <Likert label="Satisfacción general" value={satisfaction} onChange={setSatisfaction} help="Objetivo ≥ 4/5" />
          <Likert label="Carga cognitiva" value={cognitiveLoad} onChange={setCognitiveLoad} help="Objetivo ≤ 2/5" />
          <Likert label="Frustración" value={frustration} onChange={setFrustration} help="Objetivo ≤ 2/5" />
          <Likert label="Claridad del contenido" value={clarity} onChange={setClarity} help="Objetivo ≥ 4/5" />
          <Likert label="Opinión estética (1-7)" min={1} max={7} value={aesthetics} onChange={setAesthetics} help="Objetivo ≥ 5.5/7" />
          <div style={{ margin: "8px 0" }}>
            <label style={{ display: "block", fontWeight: 600 }}>Confianza en la navegación</label>
            <input
              type="number"
              min={0}
              max={100}
              value={confidencePct}
              onChange={(e) => setConfidencePct(Number(e.target.value))}
              style={inputStyle}
              placeholder="Ej. 90"
            />
            <small>Porcentaje de confianza percibida (objetivo ≥ 85%).</small>
          </div>
        </div>
      </Step>

      {/* Controles */}
      <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
        <button onClick={() => { handleBack(); }} disabled={step === 0 || busy} style={btnSecondary}>
          Atrás
        </button>
        <button
          onClick={() => {
            // Validación suave por paso para feedback temprano
            if (!canNext) validate();
            handleNext();
          }}
          disabled={!canNext || busy}
          style={btnPrimary}
        >
          {step < 2 ? "Siguiente" : (busy ? "Enviando…" : "Inscribirme")}
        </button>
      </div>

      {/* Éxito */}
      {success && (
        <div role="status" style={{ background: "#ecfdf5", color: "#065f46", padding: 12, borderRadius: 8, marginTop: 16 }}>
          <strong>Inscripción completada.</strong> Recibirás un comprobante en tu correo.
        </div>
      )}

      {/* Panel de Métricas: validación vs objetivo */}
      <div style={{ marginTop: 20, padding: 12, border: "1px dashed #cbd5e1", borderRadius: 8 }}>
        <h3 style={{ marginTop: 0 }}>Panel de métricas (simulación)</h3>
        <MetricsRow label="Tiempo de carga" goal={goals.loadTime} />
        <MetricsRow label="Tiempo de tarea" goal={goals.timeTask} />
        <MetricsRow label="Tasa de éxito" goal={goals.successRate} suffix="%" />
        <MetricsRow label="Tasa de error (conteo)" goal={goals.errorRate} />
        <MetricsRow label="Número de clics" goal={goals.clicks} />
        <MetricsRow label="Tasa de abandono" goal={goals.abandon} />
        <MetricsRow label="Satisfacción" goal={goals.sat} />
        <MetricsRow label="Carga cognitiva" goal={goals.cog} />
        <MetricsRow label="Frustración" goal={goals.fru} />
        <MetricsRow label="Claridad del contenido" goal={goals.clr} />
        <MetricsRow label="Opinión estética (1-7)" goal={goals.aes} />
        <MetricsRow label="Confianza en la navegación" goal={goals.conf} />
      </div>
    </div>
  );
}

const MetricsRow = ({ label, goal, suffix = "" }) => {
  const bg = goal.pass ? "#ecfdf5" : "#fef2f2";
  const fg = goal.pass ? "#065f46" : "#991b1b";
  return (
    <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr", gap: 8, padding: 8, marginTop: 6, background: bg, color: fg, borderRadius: 6 }}>
      <div><strong>{label}</strong></div>
      <div>Medido: <b>{goal.value}{suffix}</b></div>
      <div>Objetivo: {goal.target}</div>
    </div>
  );
};

const inputStyle = {
  display: "block",
  width: "100%",
  border: "1px solid #cbd5e1",
  borderRadius: 8,
  padding: "10px 12px",
  marginTop: 6,
  outline: "none"
};

const btnPrimary = {
  background: "#4f46e5",
  color: "white",
  border: "none",
  padding: "10px 14px",
  borderRadius: 10,
  cursor: "pointer",
  fontWeight: 600
};

const btnSecondary = {
  background: "#e2e8f0",
  color: "#0f172a",
  border: "none",
  padding: "10px 14px",
  borderRadius: 10,
  cursor: "pointer",
  fontWeight: 600
};
