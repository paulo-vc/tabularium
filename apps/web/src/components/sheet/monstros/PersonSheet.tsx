import type { Person } from './person';

/** Quem é, abaixo dos números. O segredo fica por último, para dar para ler o resto em voz alta. */
export function PersonSheet({ person }: { person: Person }) {
  const lines = [
    ['Jeito', person.manner],
    ['O que quer', person.wants],
    ['Como aliado', person.ally],
    ['Segredo', person.secret],
  ].filter(([, text]) => text);
  if (lines.length === 0) return null;
  return (
    <>
      <h3 className="fc">Quem é</h3>
      {lines.map(([label, text]) => (
        <p key={label} className="golpe">
          <b>{label}.</b> {text}
        </p>
      ))}
    </>
  );
}
