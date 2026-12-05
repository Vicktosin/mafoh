import { Foh, Logo } from "@mafoh/ui";

export default function Offline() {
  return (
    <div className="ob">
      <div className="row between"><Logo /></div>
      <div className="spacer" />
      <Foh mood="sleepy" size={100} />
      <h1 style={{ fontSize: 28 }}>You&apos;re offline</h1>
      <p className="soft">Check your data or Wi-Fi, then try again. Your progress is saved.</p>
      <a className="btn btn-primary btn-block" href="/home">Try again</a>
      <div className="spacer" />
    </div>
  );
}
