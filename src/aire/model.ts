export const org = "wra",
  site = "s1",
  actor = "james";
export const users: Record<string, string> = {
  james: "James Huth",
  tj: "TJ Remillard",
};
export const uid = () => crypto.randomUUID() as string;
export const now = () => new Date().toISOString();
export const zone = "America/New_York";
export function local(time = now()) {
  const date = new Date(time);
  return (
    date.toLocaleDateString("en-CA", { timeZone: zone }) +
    "T" +
    date.toLocaleTimeString("en-GB", {
      timeZone: zone,
      hour: "2-digit",
      minute: "2-digit",
    })
  );
}
export const day = (time = now()) => local(time).slice(0, 10);
export function instant(input: string) {
  let t = Date.parse(input + "Z");
  for (let i = 0; i < 3; i++)
    t +=
      Date.parse(input + "Z") -
      Date.parse(local(new Date(t).toISOString()) + "Z");
  const result = new Date(t).toISOString();
  if (local(result) !== input)
    throw Error("Choose a valid Eastern time outside the daylight saving gap.");
  return result;
}
export const date = (v: string) =>
  v
    ? new Date(v + "T12:00:00Z").toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        timeZone: zone,
      })
    : "—";
export const stamp = (v: string) =>
  date(day(v)) +
  " · " +
  new Date(v).toLocaleTimeString("en-US", {
    timeZone: zone,
    hour: "numeric",
    minute: "2-digit",
  }) +
  " ET";
export const offset = (n: number, from = day()) =>
  new Date(Date.parse(from) + 86400000 * n).toISOString().slice(0, 10);
export function expiration(
  end: string,
  count: string,
  years: string,
  kind: string,
) {
  if (!end || count === "") return "";
  if (!Number(count)) return end;
  if (!years || kind === "Other") return "";
  const d = new Date(end),
    month = d.getUTCMonth(),
    year = d.getUTCFullYear();
  const last = (m: number) => new Date(Date.UTC(year, m + 1, 0)).getUTCDate();
  const target = month + Number(count) * Math.round(Number(years) * 12);
  return new Date(
    Date.UTC(
      year,
      target,
      d.getUTCDate() === last(month)
        ? last(target)
        : Math.min(d.getUTCDate(), last(target)),
    ),
  )
    .toISOString()
    .slice(0, 10);
}
export function life(end: string) {
  if (!end) return "Unknown";
  const days = (Date.parse(end) - Date.parse(day())) / 86400000;
  if (days <= 0) return days ? "Past" : "Today";
  return days < 365 ? days + " days" : (days / 365.2425).toFixed(1) + " years";
}
export const periods: Record<string, number> = {
  Monthly: 1,
  Quarterly: 3,
  Semiannually: 6,
  Annually: 12,
};
export const money = (cents: number | null) =>
  cents === null
    ? "Unknown"
    : (Math.round(cents) / 100).toLocaleString("en-US", {
        style: "currency",
        currency: "USD",
        minimumFractionDigits: Math.round(cents) % 100 ? 2 : 0,
      });
export function cents(value: string) {
  if (!value) return null;
  if (!/^\d+(\.\d{1,2})?$/.test(value) || Number(value) > 1e10)
    throw Error("Enter a nonnegative USD amount with up to two decimals.");
  const [units, fraction = ""] = value.split(".");
  return Number(units) * 100 + Number(fraction.padEnd(2, "0"));
}
export type Fields = Record<string, string>;
export type Base = { id: string; org: string };
export type Scoped = Base & { site: string };
export const base = (id = uid()) => ({ id, org });
export const scoped = (id = uid()) => ({ ...base(id), site });
export type Company = Base & { name: string; group: string };
export type Person = Base & {
  first: string;
  last: string;
  title: string;
  email: string;
  phone: string;
  company: string;
};
export type Link = Scoped & { person: string; roles: string[]; notes: string };
export type Tenant = Scoped & { company: string };
export type Lease = Scoped & {
  tenant: string;
  rent: number | null;
  dollar: number | null;
  terms: Fields;
};
export function rent(leases: Lease[], status = "Active") {
  const list = leases.filter((l) => l.terms.Status === status);
  const known = list.filter((l) => l.rent !== null);
  const annual = known.reduce(
    (n, l) => n + l.rent! * (12 / periods[l.terms.Billing]),
    0,
  );
  return {
    total: money(list.length && !known.length ? null : annual / 12),
    count: list.length,
    missing: list.length - known.length,
  };
}
export type Version = {
  id: string;
  name: string;
  size: number;
  mime: string;
  by: string;
  time: string;
};
export type Doc = Scoped & {
  name: string;
  type: string;
  tenants: string[];
  date: string;
  description: string;
  versions: Version[];
  modified: string;
  by: string;
  deleted?: boolean;
};
export type Attachment = { doc: string; version: string };
export type Parties = {
  people: string[];
  vendors: { company: string; kind: string; people: string[] }[];
};
export type Common = Scoped &
  Parties & {
    subject: string;
    description: string;
    tenant: string;
    created: string;
    author: string;
  };
export type Task = Common & {
  type: "Ticket" | "Project";
  assignee: string;
  due: string;
  next: string;
  closed: string;
  closer: string;
  resolution: string;
};
export type Entry = Common & {
  type: string;
  occurred: string;
  task: string;
  files: Attachment[];
  system?: boolean;
};
export type Change = Scoped & {
  time: string;
  actor: string;
  record: string;
  entity: string;
  target: string;
  action: string;
  fields: [string, string, string][];
};
export type Data = {
  revision: number;
  organization: { id: string; name: string };
  members: { id: string; org: string; role: string }[];
  sites: (Scoped & {
    fields: Fields;
    property: string;
    structure: string;
    primary: string;
  })[];
  properties: (Base & { fields: Fields })[];
  structures: (Base & { fields: Fields; property: string })[];
  companies: Company[];
  people: Person[];
  links: Link[];
  tenants: Tenant[];
  leases: Lease[];
  docs: Doc[];
  tasks: Task[];
  entries: Entry[];
  changes: Change[];
};
export function lookup<T extends Base>(list: T[], id: string) {
  const found = list.find((v) => v.id === id);
  if (!found || found.org !== org || ("site" in found && found.site !== site))
    throw Error("This record is outside the current organization or site.");
  return found;
}
export const company = (d: Data, id: string) =>
  id ? lookup(d.companies, id).name : "";
export const tenant = (d: Data, id: string) =>
  id ? company(d, lookup(d.tenants, id).company) : "Site-Wide";
export const full = (p: Person) => [p.first, p.last].filter(Boolean).join(" ");
export const person = (d: Data, id: string) => full(lookup(d.people, id));
export const latest = (f: Doc) => f.versions[f.versions.length - 1];
export const overdue = (t: Task) => !!t.due && !t.closed && t.due < day();
export const open = (d: Data, type?: string) =>
  d.tasks
    .filter((t) => !t.closed && (!type || t.type === type))
    .sort((a, b) => (a.due || "z").localeCompare(b.due || "z"));
export const timeline = (d: Data, id: string) =>
  d.entries
    .filter((e) => e.task === id)
    .sort((a, b) => b.occurred.localeCompare(a.occurred));
export function vendors(d: Data, work = false) {
  const groups = new Map<
    string,
    {
      contact: string;
      company: string;
      tenant: string;
      kind: string;
      items: Entry[];
    }
  >();
  for (const e of [...d.entries].sort((a, b) =>
    b.occurred.localeCompare(a.occurred),
  )) {
    for (const v of e.vendors) {
      if (work && v.kind !== "Work Performed") continue;
      for (const contact of v.people.length ? v.people : [""]) {
        const key = JSON.stringify([contact, v.company, e.tenant]);
        if (!groups.has(key))
          groups.set(key, {
            contact,
            company: v.company,
            tenant: e.tenant,
            kind: v.kind,
            items: [],
          });
        const group = groups.get(key)!;
        if (!group.items.includes(e)) group.items.push(e);
      }
    }
  }
  return Array.from(groups.values());
}
export const collections = [
  "sites",
  "properties",
  "structures",
  "companies",
  "people",
  "links",
  "tenants",
  "leases",
  "docs",
  "tasks",
  "entries",
  "changes",
] as const;
export function validate(d: Data) {
  if (
    d.organization.id !== org ||
    d.sites.length !== 1 ||
    d.sites[0].id !== site
  )
    throw Error("Wrong site or organization.");
  for (const name of [...collections, "members"] as const) {
    const rows: Base[] = d[name];
    const ids = new Set();
    for (const row of rows) {
      if (
        row.org !== org ||
        ("site" in row && row.site !== site) ||
        !row.id ||
        ids.has(row.id)
      )
        throw Error("Invalid, duplicate or out-of-scope record.");
      ids.add(row.id);
    }
  }
  const s = d.sites[0];
  lookup(d.properties, s.property);
  if (s.structure && lookup(d.structures, s.structure).property !== s.property)
    throw Error("Wrong property.");
  if (s.primary && lookup(d.docs, s.primary).deleted)
    throw Error("Unavailable photo.");
  for (const p of [...d.people, ...d.tenants])
    if (p.company) lookup(d.companies, p.company);
  for (const l of d.links) lookup(d.people, l.person);
  for (const l of d.leases) lookup(d.tenants, l.tenant);
  for (const f of d.docs) {
    f.tenants.forEach((id) => lookup(d.tenants, id));
    f.versions.forEach((v) => lookup(d.members, v.by));
  }
  for (const a of [...d.tasks, ...d.entries]) {
    lookup(d.members, a.author);
    if (a.tenant) lookup(d.tenants, a.tenant);
    a.people.forEach((id) => lookup(d.people, id));
    for (const v of a.vendors) {
      lookup(d.companies, v.company);
      for (const id of v.people)
        if (!a.people.includes(id))
          throw Error("Select vendor contacts as participants.");
    }
    if ("assignee" in a) lookup(d.members, a.assignee);
    else {
      if (a.task && lookup(d.tasks, a.task).tenant !== a.tenant)
        throw Error("Tenant must match the linked ticket or project.");
      for (const ref of a.files)
        if (!lookup(d.docs, ref.doc).versions.some((v) => v.id === ref.version))
          throw Error("Invalid file version.");
    }
  }
}
