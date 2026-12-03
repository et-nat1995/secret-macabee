/** Shared, public HTTP data; credentials and draw internals are not part of these records. */
export type Exchange = {
  id: string;
  title: string;
  budget: string | null;
  date: string | null;
  status: "open" | "drawn";
};

export type RosterStatus = "pending" | "approved";
export type Participant = { id: string; name: string; status: RosterStatus };
export type Manage = { exchange: Exchange; participants: Participant[] };
export type Reveal = {
  participant: { name: string; status: RosterStatus };
  exchangeStatus: Exchange["status"];
  recipient: { name: string; wishlist: string | null } | null;
};
