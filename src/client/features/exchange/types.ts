export type Exchange = {
  id: string;
  title: string;
  budget?: string | number | null;
  date?: string | null;
  status: "open" | "drawn";
};

type Guest = { id: string; name: string };
export type Reveal = {
  participant: { name: string };
  recipient: { name: string; wishlist?: string | null } | null;
};
export type Manage = { exchange: Exchange; participants: Guest[] };
