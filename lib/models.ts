export type Config = {
  test?: boolean;
  address: string;
  block: number;
  instance: string;
  code: string;
  actors: string[];
};
export type Item = {
  id: string;
  code: string;
  state: number;
  cycle: string;
  custodian: string;
  consumer: string;
  deposit: string;
  deadline: number;
  release: boolean;
};
export type Entry = {
  name: string;
  id?: string;
  merchant?: string;
  previous?: string;
  consumer?: string;
  amount?: string;
  cycle?: string;
  hash: string;
  block: number;
};
export type Snapshot = Config & {
  items: Item[];
  events: Entry[];
  merchants: { address: string; enabled: boolean }[];
  height: number;
  admin: string;
  completed: string;
  active: string;
  refundable: string;
  credit: string;
  balance: string;
};
