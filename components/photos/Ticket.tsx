import styles from "@/components/photos/Ticket.module.css";
import { tripNumbers } from "@/lib/data/me";
import { profile } from "@/lib/data/profile";

/** Looks like the code on a boarding pass, but is only a pattern: there is nothing in it to scan. */
const CODE = Array.from({ length: 11 }, (_, row) =>
  `M0 ${row}h2M3 ${row}h1M96 ${row}h1M98 ${row}h2` + Array.from({ length: 45 }, (_, i) => ((i * 7 + row * 13 + ((i * row) % 11)) % 5 < 2 ? `M${5 + i * 2} ${row}h${1 + ((i + row) % 3) * 0.5}` : "")).join(""),
).join("");
const Code = ({ className }: { className: string }) => (
  <svg viewBox="0 -.5 100 11" preserveAspectRatio="none" aria-hidden className={className}><path d={CODE} stroke="currentColor" strokeWidth="1.02" /></svg>
);

/** A boarding pass as Philippine Airlines prints them, from Manila to everywhere. My numbers stand where the terminal, the gate and the time were. Its parent gives it its width. */
export function Ticket() {
  const [first, last] = profile.name.split(" ");
  const flight = `PR ${tripNumbers[0].count}`;
  return (
    <div data-loose className={styles.ticket}>
      <div className={styles.paper}>
        <div aria-hidden className={styles.stub}>
          <p className={styles.rule}>Boarding gates close 15 minutes before departure time. Passengers may not be accepted for travel after gates close.</p>
          <p>Business Class<br />Boarding pass</p>
          <p>{last}/<wbr />{first}</p>
          <p>MNL {flight}<br />WLD Any day</p>
          <p>1A<br />SEQ 0028</p>
          <Code className={styles.lying} />
        </div>
        <div className={styles.main}>
          <div className={styles.top}>
            <p>Business Class<br />{last}/{first}</p>
            <p>Boarding pass<br /><span className={styles.gates}>Priority access</span></p>
          </div>
          <div className={styles.route}>
            <p className={styles.big}>{flight}</p>
            <p className={styles.cities}>MNL Manila<br />WLD World</p>
            <p>Any day</p>
            <p className={styles.small}>Operated by topzdev</p>
          </div>
          <div className={styles.boxes}>
            {tripNumbers.map(({ label, count }) => <p key={label}><small>{label}</small> <b>{count}</b>{" "}</p>)}
            <p className={styles.group}><small>Group</small> <b>A</b></p>
            <p><small>Seat</small> <b>1A</b></p>
          </div>
          <p className={styles.small}>SEQ 0028 / TOPZDEV<br /><span className={styles.gates}>Gates close 15 minutes before departure</span></p>
          {/* eslint-disable-next-line @next/next/no-img-element -- a small svg */}
          <img src="/scrapbook/philippine-airlines.svg" alt="Philippine Airlines" width={473} height={78} draggable={false} className={styles.logo} />
          <Code className={styles.standing} />
        </div>
        {/* Stamped at the gate, over the line where it tears. */}
        <svg viewBox="-50 -50 100 100" aria-hidden className={styles.stamp}>
          <circle r="46" /><circle r="30" />
          <path id="round" d="M-35 0A35 35 0 0 1 35 0" /><path id="under" d="M-41 0A41 41 0 0 0 41 0" />
          <text><textPath href="#round" startOffset="50%">PHILIPPINES</textPath></text>
          <text><textPath href="#under" startOffset="50%">DEPARTURE</textPath></text>
          <text y="4">MNL</text>
        </svg>
      </div>
    </div>
  );
}
