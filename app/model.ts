export const stages = [
  "New",
  "Contacted",
  "Proposal",
  "Negotiation",
  "Won",
  "Lost",
];
export type Lead = {
  name: string;
  demoGivenName?: string;
  company: string;
  email: string;
  value: number;
  stage: string;
  last: number;
  notes: string;
  due?: string;
  draft?: string;
  approved?: boolean;
  subject?: string;
  approvalId?: string;
  history?: Contact[];
  session?: import("./assistant").Session;
};
export const day = 86400000;
export const age = (l: Lead) => Math.floor((Date.now() - l.last) / day);
export const openLead = (l: Lead) => stages.indexOf(l.stage) < 4;
export const score = (l: Lead) =>
  openLead(l)
    ? Math.min(
        99,
        30 +
          stages.indexOf(l.stage) * 14 +
          Math.min(17, age(l)) +
          Math.floor(Math.min(10, l.value / 1500)),
      )
    : 0;
export const today = () =>
  new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
export const priority = (l: Lead, limit: number) =>
  openLead(l) && (l.due ? l.due <= today() : age(l) >= limit);
export function template(l: Lead) {
  const topic = /budget|price|cost/i.test(l.notes)
    ? "walk through pricing and see which options fit your budget"
    : /demo/i.test(l.notes)
      ? "arrange a short demo focused on your team’s needs"
      : l.stage === "Proposal"
        ? "review the proposal and answer any outstanding questions"
        : "discuss your priorities and agree on a next step";
  return (
    "Hi " +
    contactName(l) +
    ",\n\nWould it be helpful to " +
    topic +
    " for " +
    l.company +
    "?\n\nIf so, would you have 15 minutes this week? I’m happy to work around your schedule.\n\nBest,\nAthanasiadis Andreas"
  );
}
export function seed(): Lead[] {
  const names =
    "Papadopoulos Giorgos,Nikolaou Maria,Konstantinou Dimitris,Georgiou Eleni,Ioannidis Nikos,Papadaki Sofia,Karagiannis Alexandros,Dimitriou Anna,Antoniou Kostas,Vasileiou Katerina,Petrou Michalis,Stavrou Christina,Markou Panagiotis,Alexiou Vasiliki,Savvidis Giannis,Lazarou Eva,Theodorou Christos,Karali Marina,Manolis Petros,Zachariou Irene,Economou Leonidas,Tsakiri Danai,Papageorgiou Stefanos,Karamanli Zoe,Samaras Vasilis,Pavlou Niki,Chatzis Antonis,Dimopoulou Georgia,Kouris Thanos,Andreou Stella,Floros Aris,Pappas Marios,Kalogerou Despoina,Katsaros Ilias,Anagnostou Amalia,Sideris Grigoris,Spanou Melina,Lamprou Foteini,Mavridis Savvas,Kyriakou Alexandra,Raptis Spiros,Angelou Natalia,Komninos Filippos,Tsakona Evi,Kontos Loukas,Arvaniti Chara,Mitropoulos Manos,Panagiotou Ioanna".split(
      ",",
    );
  const companies = [
    "Northstar",
    "Orbit Labs",
    "Forma Studio",
    "Vertex",
    "Brightline",
    "Lumen",
    "Acme",
    "Arcadia",
    "Helios",
    "Atlas",
    "Cobalt",
    "Motion",
    "Pioneer",
    "Nova",
    "Vela",
    "Meridian",
  ];
  return Array.from({ length: 48 }, (_, i) => ({
    name: names[i],
    demoGivenName: names[i].split(" ")[1],
    company:
      companies[i % 16] + ["", " Europe", " Digital"][Math.floor(i / 16)],
    email: "lead" + i + "@example.com",
    stage: stages[[3, 2, 3, 1, 0, 1, 2, 4, 0, 1, 2, 3, 0, 4, 5, 0][i % 16]],
    value: i === 0 ? 18500 : 1500 + ((i * 137) % 130) * 100,
    last:
      Date.now() -
      day *
        (i === 0
          ? 18
          : [
              0, 1, 1, 2, 2, 2, 2, 2, 2, 3, 3, 3, 4, 4, 4, 4, 4, 5, 5, 6, 6, 6,
              6, 7, 7, 7, 8, 8, 8, 8, 8, 8, 8, 8, 9, 10, 10, 10, 11, 11, 11, 11,
              12, 12, 13, 13, 13, 14,
            ][(i * 17) % 48]),
    notes: [
      "Budget is the final concern. Asked about pricing options.",
      "Sent proposal after demo. Waiting on operations team.",
      "Requested implementation timeline before signing.",
      "Interested in a product demo.",
      "Inbound inquiry about team plans.",
    ][i % 5],
  }));
}

const currency = new Intl.NumberFormat("el-GR", {
  style: "currency",
  currency: "EUR",
});
export const euro = (n: number) => currency.format(n);
export function contactName(l: Lead) {
  return l.demoGivenName || l.name.trim().split(/\s+/)[0];
}
export function localDemo(saved: Lead[] | null) {
  const sample = seed();
  if (!saved) return sample;
  const oldNames = [
    "Olivia Bennett",
    "James Wilson",
    "Sophia Carter",
    "Lucas Meyer",
    "Emily Foster",
    "Alex Morgan",
    "Mia Davis",
    "Noah Lewis",
    "Eleni Papas",
    "Leo Scott",
    "Eva Walker",
    "Sofia King",
    "Theo Green",
    "Sam Taylor",
    "Iris Jones",
    "Max Parker",
    ..."Anna Bell,Daniel Cole,Lena Rossi,Tom Webb,Grace Hall,Oliver Taylor,Paula Lee,Chris Wells,Nina Patel,Ryan West,Hugo Costa,Louis Grant,Maria Ellis,Simon Yang,Amy Evans,Nick Black,Jane Diaz,Mark Allen,Chloe Fox,Alexis Stone,Sam Reed,Aaron Miles,Sara Chan,David Moore,Clara White,Steve Chen,Georgia Perez,Kate Miller,Ava Hunt,Isla Shaw,Julia Ray,Adam Young".split(
      ",",
    ),
  ];

  const byEmail = new Map(
    sample.map((a, i) => [a.email, { a, old: oldNames[i] }]),
  );
  return saved.map((l) => {
    const match = byEmail.get(l.email);
    if (
      !match ||
      match.old !== l.name ||
      match.a.company !== l.company ||
      l.draft ||
      l.session
    )
      return l;
    return { ...l, name: match.a.name, demoGivenName: match.a.demoGivenName };
  });
}

export type Contact = {
  at: number;
  channel: string;
  body: string;
  subject?: string;
  to?: string;
  providerId?: string;
};
export function recordContact(
  lead: Lead,
  channel: string,
  body: string,
  meta: Pick<Contact, "subject" | "to" | "providerId"> = {},
): Lead {
  const at = Date.now();
  return {
    ...lead,
    last: at,
    due: "",
    session: undefined,
    approved: false,
    approvalId: undefined,
    ...(meta.providerId ? { draft: undefined, subject: undefined } : {}),
    history: [{ at, channel, body, ...meta }, ...(lead.history ?? [])],
  };
}
