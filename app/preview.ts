import { age, template, type Lead } from "./model";
export function preview(lead: Lead, language: string, question: string) {
  const greek = language === "Greek";
  const pick = (en: string, el: string) => (greek ? el : en);
  const cost = /price|budget|cost|τιμ[ήη]|κόστος/i.test(lead.notes);
  const demo = /demo|παρουσίαση/i.test(lead.notes);
  const brief = {
    insight: pick(
      lead.company +
        " · " +
        lead.stage +
        " · " +
        age(lead) +
        " days since contact",
      lead.company +
        " · " +
        lead.stage +
        " · " +
        age(lead) +
        " ημέρες από την τελευταία επαφή",
    ),
    objection: cost
      ? pick(
          "The notes mention pricing. Confirm what fits the budget.",
          "Οι σημειώσεις αναφέρουν την τιμή. Επιβεβαίωσε τον διαθέσιμο προϋπολογισμό.",
        )
      : pick(
          "No pricing concern recorded. Ask what could delay a decision.",
          "Δεν αναφέρεται θέμα τιμής. Ρώτησε τι μπορεί να καθυστερήσει την απόφαση.",
        ),
    strategy: cost
      ? pick(
          "Identify the essentials before discussing packages.",
          "Ξεκαθάρισε τις βασικές ανάγκες πριν προτείνεις πακέτο.",
        )
      : demo
        ? pick(
            "Focus the demo on one real workflow.",
            "Δείξε μία πραγματική ροή εργασίας στην παρουσίαση.",
          )
        : pick(
            "Ask which outcome matters most to the team.",
            "Ρώτησε ποιο αποτέλεσμα έχει μεγαλύτερη σημασία για την ομάδα.",
          ),
    next: lead.due
      ? pick("Follow up on ", "Επικοινώνησε στις ") + lead.due
      : pick(
          "Offer a 15-minute call this week.",
          "Πρότεινε μια κλήση 15 λεπτών αυτή την εβδομάδα.",
        ),
  };
  const chat = /call|κλήση/i.test(question)
    ? cost
      ? pick(
          "Ask “What budget range should we work within?”",
          "Ρώτησε «Σε ποιο εύρος κόστους θέλετε να κινηθούμε;»",
        )
      : pick(
          "Ask “What would make this worthwhile for your team?”",
          "Ρώτησε «Τι θα έκανε αυτή τη συνεργασία χρήσιμη για την ομάδα σας;»",
        )
    : brief.objection + " " + brief.strategy;
  const draft = pick(
    template(lead),
    "Καλησπέρα σας,\n\nΘα σας εξυπηρετούσε μια σύντομη κλήση αυτή την εβδομάδα για να συζητήσουμε " +
      (cost
        ? "το κόστος και τις βασικές σας ανάγκες"
        : demo
          ? "μια παρουσίαση για την ομάδα σας"
          : "τα επόμενα βήματα") +
      ";\n\nΜε εκτίμηση,\nAthanasiadis Andreas",
  );
  return { brief, chat, draft };
}
