import { useEffect, useRef, useState } from "react";

const HELPLINES = [["112", "Emergency"], ["1091", "Women helpline"], ["108", "Ambulance"]];

const load = () => {
  try { return JSON.parse(localStorage.getItem("contacts")) || []; }
  catch { return []; }
};

export default function App() {
  const [contacts, setContacts] = useState(load);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState("");
  const [call, setCall] = useState(null); // null | "waiting" | "ringing"
  const timer = useRef();
  const audio = useRef();

  useEffect(() => {
    try { localStorage.setItem("contacts", JSON.stringify(contacts)); } catch {}
  }, [contacts]);

  function addContact(e) {
    e.preventDefault();
    let digits = phone.replace(/\D/g, "");
    if (digits.length === 10) digits = "91" + digits;
    if (!name.trim() || digits.length < 11) return setStatus("Enter a name and a 10-digit number.");
    setContacts([...contacts, { name: name.trim(), phone: digits }]);
    setName(""); setPhone(""); setStatus("");
  }

  function sos() {
    const base = "I need help. Please call me.";
    setMessage(base);
    setStatus("Finding your location...");
    if (!navigator.geolocation) return setStatus("Location not supported. Send the message below.");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setMessage(`${base} My location: https://maps.google.com/?q=${coords.latitude},${coords.longitude}`);
        setStatus("Location ready. Tap a contact to send.");
      },
      () => setStatus("Couldn't get location. Allow location access, or send without it."),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  function ring() {
    const ctx = audio.current;
    [0, 0.4].forEach((delay) => {
      const osc = ctx.createOscillator();
      osc.frequency.value = 480;
      osc.connect(ctx.destination);
      osc.start(ctx.currentTime + delay);
      osc.stop(ctx.currentTime + delay + 0.3);
    });
  }

  function startFakeCall() {
    audio.current = new (window.AudioContext || window.webkitAudioContext)();
    setCall("waiting");
    timer.current = setTimeout(() => {
      setCall("ringing");
      ring();
      timer.current = setInterval(ring, 2000);
    }, 5000);
  }

  function endCall() {
    clearTimeout(timer.current);
    clearInterval(timer.current);
    audio.current?.close();
    setCall(null);
  }

  const text = encodeURIComponent(message);

  return (
    <main>
      <style>{`
        body { margin: 0; background: #eef1fb; color: #1b1f4b; font-family: system-ui, sans-serif; }
        main { max-width: 420px; margin: auto; padding: 20px; }
        button, a, input { font: inherit; border-radius: 10px; padding: 12px; }
        button, a { border: 0; background: #1b1f4b; color: #fff; text-decoration: none; text-align: center; cursor: pointer; }
        input { border: 1px solid #9aa0c8; width: 100%; box-sizing: border-box; margin-bottom: 8px; }
        .sos { display: block; width: 200px; height: 200px; margin: 24px auto; border-radius: 50%; background: #d7263d; font-size: 3rem; font-weight: 800; }
        .row { display: flex; gap: 8px; align-items: center; margin-bottom: 8px; }
        .row > * { flex: 1; }
        .call { position: fixed; inset: 0; background: #10122b; color: #fff; display: flex; flex-direction: column; justify-content: space-around; align-items: center; }
        .call button { width: 160px; background: #d7263d; }
      `}</style>

      <h1>Safety companion</h1>
      <button className="sos" onClick={sos}>SOS</button>
      <p role="status">{status}</p>

      {message && contacts.length === 0 && <p>Add a contact below to send your alert.</p>}
      {message && contacts.map((c) => (
        <div className="row" key={c.phone}>
          <span>{c.name}</span>
          <a href={`https://wa.me/${c.phone}?text=${text}`} target="_blank" rel="noreferrer">WhatsApp</a>
          <a href={`sms:+${c.phone}?body=${text}`}>SMS</a>
        </div>
      ))}

      <h2>Call for help</h2>
      <div className="row">
        {HELPLINES.map(([num, label]) => (
          <a key={num} href={`tel:${num}`}><b>{num}</b><br /><small>{label}</small></a>
        ))}
      </div>

      <h2>Trusted contacts</h2>
      {contacts.map((c, i) => (
        <div className="row" key={i}>
          <span>{c.name}, +{c.phone}</span>
          <button style={{ flex: 0 }} onClick={() => setContacts(contacts.filter((_, j) => j !== i))}>Remove</button>
        </div>
      ))}
      <form onSubmit={addContact}>
        <input placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} />
        <input placeholder="Phone number" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
        <button>Add contact</button>
      </form>

      <h2>Fake call</h2>
      <button onClick={startFakeCall} disabled={!!call}>
        {call === "waiting" ? "Ringing in 5 seconds..." : "Start fake call"}
      </button>

      {call === "ringing" && (
        <div className="call">
          <div style={{ textAlign: "center" }}><h1>Mom</h1><p>Incoming call</p></div>
          <button onClick={endCall}>End call</button>
        </div>
      )}
    </main>
  );
}
