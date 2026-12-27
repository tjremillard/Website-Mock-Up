import {
  type Data,
  base,
  scoped,
  org,
  site,
  actor,
  now,
  offset,
  instant,
  users,
  type Company,
} from "./model";
const companies: Company[] = [];
for (const [group, names] of Object.entries({
  "National wireless carriers": "AT&T|DISH Wireless|T-Mobile|Verizon",
  "Regional wireless carriers":
    "Appalachian Wireless|C Spire|Carolina West Wireless|Cellcom|GCI|Nex-Tech Wireless|Union Wireless|UScellular|Viaero Wireless",
  "Tower companies and infrastructure operators":
    "American Tower|Array Digital Infrastructure|Crown Castle|Diamond Communications|Everest Infrastructure Partners|Harmoni Towers|Phoenix Tower International|SBA Communications|Tillman Infrastructure|Vertical Bridge",
  "Neutral host, DAS and small cell":
    "Arium Networks|Boingo Wireless|Boldyn Networks|Extenet|Mobilitie (Legacy)|SOLiD|ZenFi Networks",
  "Fixed wireless and broadband":
    "Astound Broadband|Cambium Networks|Comcast|Everywhere Wireless|GeoLinks|Monkeybrains|Nextlink Internet|Rise Broadband|Starry|US Internet|Zayo",
  "Satellite and emerging networks":
    "Amazon Leo|AST SpaceMobile|Eutelsat OneWeb|Starlink",
  "Legacy carriers": "Clearwire|Cricket Wireless|MetroPCS|Nextel|Sprint",
  "Site directory":
    "Smartlink|Centerline|MasTec|Black & Veatch|Bristol Properties|Harbor Management",
}))
  for (const name of names.split("|"))
    companies.push({ ...base("co" + companies.length), name, group });
const co = (name: string) => companies.find((c) => c.name === name)!.id;
const at = (days: number) => instant(offset(days) + "T10:30");
export async function seed() {
  const files = new Map<string, Blob>();
  const d: Data = {
    revision: 0,
    organization: { id: org, name: "Wireless Realty Advisors" },
    members: Object.keys(users).map((id) => ({
      ...base(id),
      role: id === actor ? "Manager" : "Member",
    })),
    sites: [
      {
        ...scoped(site),
        fields: {
          "Site name": "N 4th Street",
          "Site number": "MA-1304",
          Latitude: "41.7035",
          Longitude: "-71.1557",
        },
        property: "p",
        structure: "r",
        primary: "roof",
      },
    ],
    properties: [
      {
        ...base("p"),
        fields: {
          "Street address": "180 N 4th Street",
          City: "Fall River",
          State: "MA",
          ZIP: "02720",
          County: "Bristol",
        },
      },
    ],
    structures: [
      {
        ...base("r"),
        property: "p",
        fields: {
          "Structure type": "Rooftop",
          "Height (AGL, ft)": "85",
          "Ground elevation (AMSL, ft)": "106",
          "Building type": "Commercial office",
          Stories: "6",
        },
      },
    ],
    companies,
    people: [
      ["Rebecca", "Jones", "Project Manager", "Smartlink"],
      ["Marcus", "Lee", "Building Engineer", "Harbor Management"],
      ["Anna", "Chen", "Property Manager", "Harbor Management"],
      ["David", "Walsh", "Owner", "Bristol Properties"],
    ].map(([first, last, title, name], i) => ({
      ...base("c" + i),
      first,
      last,
      title,
      company: co(name),
      email: first.toLowerCase() + "@example.com",
      phone: "(508) 555-01" + (10 + i),
    })),
    links: ["Site Access", "Property Manager", "Landlord"].map((role, i) => ({
      ...scoped("l" + i),
      roles: i ? [role] : [role, "Emergency Contact"],
      person: "c" + (i + 1),
      notes: i ? "" : "Call before visiting the north stairwell.",
    })),
    tenants: ["Verizon", "AT&T", "T-Mobile"].map((name, i) => ({
      ...scoped("t" + i),
      company: co(name),
    })),
    leases: ["2031-06-30", "2029-12-31", "2033-03-31"].map((end, i) => ({
      ...scoped("lease" + i),
      tenant: "t" + i,
      rent: [350000, 280000, 320000][i],
      dollar: null,
      terms: {
        "Tenant Site ID": ["VZW-FR04", "ATT-441", "TM-18"][i],
        Infrastructure: "Wireless",
        Status: "Active",
        Billing: "Monthly",
        Escalator: "Fixed Percentage",
        "Rate %": ["2.5", "3", "10"][i],
        Cadence: i === 2 ? "Upon Renewal" : "Annually",
        "Current term expiration": end,
        "Lease effective": "2019-01-01",
        "Rent commencement": "2019-03-01",
        "Remaining options": "2",
        "Renewal years": "5",
        "Renewal type": "Tenant Option",
        Notes: "Rooftop antenna array with shared access by appointment.",
      },
    })),
    tasks: [],
    entries: [],
    docs: [],
    changes: [],
  };
  for (const [i, subject] of [
    "Verizon Rooftop Access Request",
    "AT&T Rent Discrepancy",
    "T-Mobile Emergency Site Access",
    "Verizon C-Band Modification",
    "T-Mobile Lease Renewal",
    "AT&T Annual Rent Escalation Review",
    "Verizon Equipment Removal",
    "Rooftop HVAC Repair",
  ].entries()) {
    const closed = i >= 5;
    d.tasks.push({
      ...scoped("w" + i),
      subject,
      type: [3, 4, 6].includes(i) ? "Project" : "Ticket",
      tenant: ["t0", "t1", "t2", "t0", "t2", "t1", "t0", ""][i],
      author: actor,
      created: at(-40),
      assignee: i === 2 || i === 4 ? "tj" : actor,
      due: offset([1, -2, 0, 30, 75, -5, -6, -7][i]),
      next: [
        "Confirm access with the property manager",
        "Reconcile August payment with the rent schedule",
        "Coordinate emergency entry with building staff",
        "Review revised drawings with engineering.",
        "Confirm renewal notice window",
        "",
        "",
        "",
      ][i],
      description: [
        "Arrange a two-hour maintenance window.",
        "The latest remittance is $125 below the scheduled amount.",
        "Crew needs urgent access to the equipment cabinet.",
        "Coordinate the proposed C-Band upgrade on the north parapet with Smartlink and Verizon.",
        "Review options before the renewal window opens.",
        "Verify the new base rent.",
        "Remove legacy radio cabinets.",
        "Repair the condenser.",
      ][i],
      people: [],
      vendors: [],
      closed: closed ? at(0 - i) : "",
      closer: closed ? actor : "",
      resolution: closed ? "Completion verified." : "",
    });
  }
  d.docs = await Promise.all(
    [
      ["drawing", "Verizon C-Band drawings", "Construction Drawings", "t0"],
      ["analysis", "Rooftop structural analysis", "Structural Analysis", "t0"],
      ["lease", "Verizon rooftop lease", "Lease Agreement", "t0"],
      ["amendment", "AT&T second amendment", "Lease Amendment", "t1"],
      [
        "coi",
        "Smartlink liability certificate",
        "Certificate of Insurance",
        "t0",
      ],
      ["survey", "North roof survey", "Survey", ""],
      ["roof", "North rooftop array", "Site Photos", ""],
    ].map(async ([id, name, type, t], i) => {
      const filename = id + (id === "roof" ? ".png" : ".pdf"),
        res = await fetch("/aire/" + filename);
      if (!res.ok) throw Error("Cannot load " + filename);
      const blob = await res.blob(),
        time = at([-1, -5, -35, -31, -18, -33, -32][i]);
      files.set(id + "1", blob);
      return {
        ...scoped(id),
        name,
        type,
        tenants: t ? [t] : [],
        date: time.slice(0, 10),
        description:
          id === "drawing"
            ? "Sector A mounting and cable routing for engineering review."
            : "Illustrative site record for N 4th Street.",
        modified: time,
        by: actor,
        versions: [
          {
            id: id + "1",
            name: filename,
            size: blob.size,
            mime: blob.type,
            by: actor,
            time,
          },
        ],
      };
    }),
  );
  const logs = [
    [
      "3",
      "New Leasing Inquiry",
      "C-Band upgrade inquiry",
      "Rebecca requested space for new radios.",
      "Smartlink",
      "Inquiry",
    ],
    [
      "3",
      "Phone Call",
      "Reviewed upgrade scope",
      "Discussed sector A mount and cable clearance.",
      "Smartlink",
    ],
    [
      "3",
      "Site Visit",
      "Rooftop site walk",
      "Rebecca measured the north parapet and confirmed stair access.",
      "Smartlink",
      "Work Performed",
      "coi",
    ],
    [
      "3",
      "Meeting",
      "Structural review",
      "Engineering requested revised cable paths.",
      "Black & Veatch",
      "Interaction",
      "analysis",
    ],
    [
      "3",
      "Email",
      "Received preliminary drawings",
      "Rebecca sent the first layout for review.",
      "Smartlink",
      "Interaction",
      "drawing",
    ],
    [
      "0",
      "Email",
      "Access window requested",
      "Crew requested a two-hour slot.",
      "Centerline",
    ],
    [
      "0",
      "Phone Call",
      "Checked visitor requirements",
      "Building manager needs the crew list.",
    ],
    [
      "1",
      "Lease Administration",
      "Reviewed amendment",
      "Compared current base rent to schedule.",
      "",
      "",
      "amendment",
    ],
    [
      "1",
      "Email",
      "Requested remittance detail",
      "Asked accounting about the shortfall.",
    ],
    [
      "2",
      "Phone Call",
      "Service interruption reported",
      "Technician needs rooftop entry.",
      "MasTec",
    ],
    [
      "4",
      "Meeting",
      "Renewal strategy",
      "Review notice requirements and rates.",
    ],
    [
      "4",
      "Email",
      "Requested lease abstract",
      "Legal team will confirm the notice date.",
    ],
    [
      "5",
      "Lease Administration",
      "Applied annual escalation",
      "Verified the new rent amount.",
    ],
    [
      "6",
      "Equipment Modification",
      "Removed legacy equipment",
      "Contractor cleared old radios.",
      "Centerline",
      "Work Performed",
    ],
    [
      "7",
      "Maintenance & Repair",
      "Condenser serviced",
      "Replaced fan and verified operation.",
    ],
    [
      "",
      "General Note",
      "Reviewed shared roof plan",
      "Identified available areas for future equipment.",
    ],
    [
      "",
      "Site Access",
      "Checked stairwell keys",
      "Access cabinet inventory complete.",
    ],
    [
      "",
      "Email",
      "Survey filed",
      "Roof dimensions recorded.",
      "",
      "",
      "survey",
    ],
    [
      "",
      "Meeting",
      "Portfolio review",
      "Reviewed occupancy and available roof area.",
      "Crown Castle",
    ],
    ["", "Site Visit", "Inspected safety rail", "No loose sections found."],
    [
      "",
      "Phone Call",
      "Updated emergency procedure",
      "Call building engineer before dispatch.",
    ],
  ];
  logs.forEach(([task, type, subject, description, v, kind, file], i) => {
    const id = task ? "w" + task : "",
      time = at(
        [
          -28, -23, -16, -4, -1, -3, -2, -8, -4, -1, -21, -13, -9, -10, -11,
          -30, -17, -32, -22, -15, -12,
        ][i],
      );
    const people =
      v === "Smartlink" ? ["c0"] : i === 6 ? ["c2"] : i === 9 ? ["c1"] : [];
    d.entries.push({
      ...scoped("a" + i),
      task: id,
      type,
      subject,
      description,
      occurred: time,
      created: time,
      author: actor,
      tenant: id ? d.tasks[+task].tenant : "",
      people,
      vendors: v
        ? [
            {
              company: co(v),
              kind: kind || "Interaction",
              people: v === "Smartlink" ? people : [],
            },
          ]
        : [],
      files: file ? [{ doc: file, version: file + "1" }] : [],
    });
  });
  for (const t of d.tasks.filter((t) => t.closed))
    d.entries.push({
      ...scoped("closed" + t.id),
      task: t.id,
      type: "Closed",
      subject: t.subject + " closed",
      description: t.resolution,
      occurred: t.closed,
      created: t.closed,
      author: actor,
      tenant: t.tenant,
      people: [],
      vendors: [],
      files: [],
      system: true,
    });
  d.changes.push({
    ...scoped("initial"),
    actor,
    time: now(),
    entity: "Site",
    record: "N 4th Street",
    target: site,
    action: "Demo initialized",
    fields: [["Site number", "", "MA-1304"]],
  });
  return { d, files };
}
