import { useState, useEffect, useRef, useCallback } from "react";
import * as d3 from "d3";

const TABS = ["Use Cases", "Graph Data Model", "Multi-Hop Reasoning"];

// ─── USE CASES ────────────────────────────────────────────────────────────────
const USE_CASES = [
  {
    id: "fraud",
    icon: "⚡",
    category: "Risk & Compliance",
    title: "Fraud Ring Detection",
    description:
      "Identify coordinated fraud rings by traversing shared devices, addresses, and behavioral signals across seemingly unrelated accounts.",
    hops: 4,
    urgency: "CRITICAL",
    value: "Prevent $M losses per ring",
  },
  {
    id: "aml",
    icon: "🔄",
    category: "Risk & Compliance",
    title: "Anti-Money Laundering",
    description:
      "Trace layering patterns through shell companies, offshore accounts, and complex ownership structures to detect illicit fund flows.",
    hops: 6,
    urgency: "CRITICAL",
    value: "Regulatory compliance + SAR filing",
  },
  {
    id: "ubo",
    icon: "🏛️",
    category: "KYC / Compliance",
    title: "Ultimate Beneficial Ownership",
    description:
      "Resolve true ownership through multi-tier corporate structures, trusts, and nominee arrangements to identify sanctioned or PEP individuals.",
    hops: 7,
    urgency: "HIGH",
    value: "Onboarding & ongoing monitoring",
  },
  {
    id: "sanctions",
    icon: "🚫",
    category: "KYC / Compliance",
    title: "Sanctions & PEP Screening",
    description:
      "Screen not just direct counterparties but their extended network — family, associates, controlled entities — against OFAC, UN, EU lists.",
    hops: 3,
    urgency: "CRITICAL",
    value: "Avoid regulatory fines",
  },
  {
    id: "credit",
    icon: "📉",
    category: "Credit Risk",
    title: "Credit Risk Contagion",
    description:
      "Model cascading credit risk when a corporate borrower defaults by traversing supply chain relationships, shared collateral, and counterparty exposure.",
    hops: 5,
    urgency: "HIGH",
    value: "Portfolio stress testing",
  },
  {
    id: "rm",
    icon: "🤝",
    category: "Relationship Banking",
    title: "Relationship Manager Intelligence",
    description:
      "Surface the full relationship web of a corporate client: subsidiaries, directors' personal accounts, cross-sell whitespace, and competitor banking relationships.",
    hops: 4,
    urgency: "MEDIUM",
    value: "Revenue growth + retention",
  },
  {
    id: "kyc",
    icon: "🔍",
    category: "KYC / Compliance",
    title: "Enhanced Due Diligence",
    description:
      "Automate EDD by computing risk scores from ownership opacity, jurisdiction exposure, transaction velocity, and adverse media across the entity graph.",
    hops: 5,
    urgency: "HIGH",
    value: "Reduce manual review 70%",
  },
  {
    id: "crosssell",
    icon: "💡",
    category: "Revenue",
    title: "Cross-Sell Opportunity Discovery",
    description:
      "Identify product gaps for corporate clients by mapping the full relationship — directors' personal portfolios, subsidiaries, peer company profiles — to spot wallet share.",
    hops: 3,
    urgency: "MEDIUM",
    value: "$XM revenue per RM",
  },
  {
    id: "network",
    icon: "🕸️",
    category: "Risk & Compliance",
    title: "Transaction Network Analysis",
    description:
      "Detect structuring, round-tripping, and unusual velocity patterns in transaction graphs — even across different currencies, instruments, and correspondent banks.",
    hops: 5,
    urgency: "HIGH",
    value: "STR/SAR automation",
  },
  {
    id: "liquidity",
    icon: "💧",
    category: "Treasury",
    title: "Intraday Liquidity Monitoring",
    description:
      "Real-time traversal of cash positions, committed credit lines, pledged collateral, and payment obligations across all legal entities and jurisdictions.",
    hops: 4,
    urgency: "HIGH",
    value: "Capital efficiency",
  },
];

// ─── GRAPH MODEL NODES ────────────────────────────────────────────────────────
const NODE_GROUPS = [
  {
    group: "People & Identity",
    color: "#f59e0b",
    nodes: [
      { label: "Individual", props: ["personId", "name", "dob", "nationality", "riskRating", "pepFlag"] },
      { label: "Director / Officer", props: ["role", "appointedDate", "resignedDate", "signingAuthority"] },
      { label: "BeneficialOwner", props: ["ownershipPct", "controlType", "verifiedDate"] },
      { label: "RelationshipMgr", props: ["rmId", "employeeId", "tier", "portfolio", "revenue"] },
    ],
  },
  {
    group: "Corporate & Legal Entities",
    color: "#60a5fa",
    nodes: [
      { label: "LegalEntity", props: ["leiCode", "jurisdiction", "entityType", "incorporationDate", "status"] },
      { label: "CorporateGroup", props: ["groupId", "parentLei", "ultimateParentLei", "consolidatedRisk"] },
      { label: "Trust / SPV", props: ["trustType", "settlor", "trustee", "beneficiaries", "jurisdiction"] },
    ],
  },
  {
    group: "Accounts & Products",
    color: "#34d399",
    nodes: [
      { label: "Account", props: ["accountId", "type", "currency", "balance", "openDate", "status", "riskScore"] },
      { label: "CreditCard", props: ["cardNumber", "creditLimit", "currentBalance", "rewardsTier"] },
      { label: "Loan / Mortgage", props: ["facilityId", "amount", "rate", "collateral", "covenants"] },
      { label: "Product", props: ["productCode", "productFamily", "fees", "margin"] },
    ],
  },
  {
    group: "Transactions & Events",
    color: "#f87171",
    nodes: [
      { label: "Transaction", props: ["txnId", "amount", "currency", "timestamp", "channel", "status", "riskScore"] },
      { label: "PaymentInstruction", props: ["swift", "iban", "correspondentBank", "purpose"] },
      { label: "AlertEvent", props: ["alertId", "type", "severity", "triggeredBy", "disposition"] },
    ],
  },
  {
    group: "Operational Context",
    color: "#c084fc",
    nodes: [
      { label: "Device", props: ["deviceId", "fingerprint", "os", "firstSeen", "lastSeen", "fraudFlag"] },
      { label: "IPAddress", props: ["ip", "geolocation", "vpnFlag", "torFlag", "proxyFlag"] },
      { label: "Address", props: ["addressId", "street", "city", "country", "type", "verifiedDate"] },
      { label: "Merchant", props: ["merchantId", "mcc", "name", "country", "riskCategory"] },
      { label: "Country / Jurisdiction", props: ["isoCode", "fatfStatus", "sanctionsList", "corruptionIndex"] },
    ],
  },
];

const RELATIONSHIPS = [
  { from: "Individual", to: "Account", rel: "HAS_ACCOUNT", props: "since, role" },
  { from: "Individual", to: "CreditCard", rel: "HOLDS_CARD", props: "primary/secondary" },
  { from: "Individual", to: "Device", rel: "USES_DEVICE", props: "lastUsed, frequency" },
  { from: "Individual", to: "Address", rel: "RESIDES_AT", props: "since, type" },
  { from: "Individual", to: "LegalEntity", rel: "DIRECTOR_OF", props: "role, since" },
  { from: "Individual", to: "LegalEntity", rel: "OWNS", props: "pct, direct/indirect" },
  { from: "Individual", to: "Individual", rel: "ASSOCIATED_WITH", props: "type, strength" },
  { from: "LegalEntity", to: "LegalEntity", rel: "SUBSIDIARY_OF", props: "ownershipPct" },
  { from: "LegalEntity", to: "Account", rel: "HAS_ACCOUNT", props: "since, signatories" },
  { from: "LegalEntity", to: "Country / Jurisdiction", rel: "INCORPORATED_IN", props: "date" },
  { from: "Account", to: "Transaction", rel: "INITIATED", props: "channel" },
  { from: "Transaction", to: "Account", rel: "CREDITED_TO", props: "valueDate" },
  { from: "Transaction", to: "Merchant", rel: "AT_MERCHANT", props: "mcc, country" },
  { from: "Transaction", to: "Device", rel: "INITIATED_FROM", props: "ipAddress" },
  { from: "Transaction", to: "PaymentInstruction", rel: "HAS_INSTRUCTION", props: "" },
  { from: "PaymentInstruction", to: "Country / Jurisdiction", rel: "ROUTED_THROUGH", props: "correspondentBank" },
  { from: "RelationshipMgr", to: "LegalEntity", rel: "MANAGES", props: "since, revenue, tier" },
  { from: "Account", to: "AlertEvent", rel: "TRIGGERED", props: "alertType" },
  { from: "CreditCard", to: "Transaction", rel: "FUNDED_BY", props: "" },
  { from: "Trust / SPV", to: "Individual", rel: "BENEFICIARY_IS", props: "pct" },
  { from: "Trust / SPV", to: "LegalEntity", rel: "HOLDS", props: "assetType" },
];

// ─── MULTI-HOP EXAMPLES ──────────────────────────────────────────────────────
const MULTIHOP_EXAMPLES = [
  {
    id: "fraud-ring",
    icon: "⚡",
    title: "Fraud Ring Discovery",
    useCase: "Fraud Detection",
    scenario:
      "A new credit card application triggers a fraud check. The agent must determine if this applicant belongs to a coordinated fraud ring.",
    query: `MATCH path = (a:Individual {name:'John Doe'})
  -[:USES_DEVICE]->(d:Device)
  <-[:USES_DEVICE]-(b:Individual)
  -[:HAS_ACCOUNT]->(acc:Account)
  -[:INITIATED]->(t:Transaction {status:'DISPUTED'})
  -[:CREDITED_TO]->(mule:Account)
WHERE b.personId <> a.personId
RETURN path, count(t) as disputedTxns
ORDER BY disputedTxns DESC`,
    hops: [
      {
        step: 1,
        node: "Individual: John Doe",
        nodeType: "Individual",
        action: "Start — new card applicant",
        detail: "personId: P-9921, riskRating: UNKNOWN",
        color: "#f59e0b",
      },
      {
        step: 2,
        node: "Device: iPhone-FP-7743",
        nodeType: "Device",
        action: "[:USES_DEVICE] → shared device fingerprint",
        detail: "fingerprint: a3f9..., fraudFlag: false, 8 accounts linked",
        color: "#c084fc",
      },
      {
        step: 3,
        node: "Individual: Maria Chen",
        nodeType: "Individual",
        action: "[:USES_DEVICE] ← another user of same device",
        detail: "personId: P-3371, riskRating: HIGH",
        color: "#f59e0b",
      },
      {
        step: 4,
        node: "Account: ACC-7712",
        nodeType: "Account",
        action: "[:HAS_ACCOUNT] → linked account",
        detail: "type: checking, 14 disputed transactions in 30d",
        color: "#34d399",
      },
      {
        step: 5,
        node: "Transaction: TXN-Batch",
        nodeType: "Transaction",
        action: "[:INITIATED] → 14 disputed txns",
        detail: "Total: $47,200, all CNP, 48hr window",
        color: "#f87171",
      },
      {
        step: 6,
        node: "Account: MULE-0091 (Known Mule)",
        nodeType: "Account",
        action: "[:CREDITED_TO] → destination mule account",
        detail: "⚠️ Previously flagged — SAR filed Q3",
        color: "#f87171",
      },
    ],
    conclusion:
      "John Doe's device is shared with a HIGH-risk individual whose account funnels disputed transactions to a known mule. DECLINE application + file SAR referral.",
    cypher_insight:
      "4-hop traversal surfaces fraud ring membership that point-in-time checks would never find. Device sharing is the critical link.",
  },
  {
    id: "aml-layering",
    icon: "🔄",
    title: "AML — Layering via Shell Chain",
    useCase: "Anti-Money Laundering",
    scenario:
      "A corporate client wires $2.8M in 3 tranches to a vendor. The AML agent must assess whether this is layering through shell entities.",
    query: `MATCH path = (src:LegalEntity {leiCode:'CORP-A'})
  -[:HAS_ACCOUNT]->(:Account)
  -[:INITIATED]->(t:Transaction)
  -[:CREDITED_TO]->(:Account)
  <-[:HAS_ACCOUNT]-(shell1:LegalEntity)
  -[:SUBSIDIARY_OF]->(shell2:LegalEntity)
  -[:INCORPORATED_IN]->(c:Country {fatfStatus:'HIGH_RISK'})
  -[:HOLDS]->(final:Account)
WHERE t.amount > 500000
RETURN path`,
    hops: [
      {
        step: 1,
        node: "LegalEntity: Apex Trading Corp",
        nodeType: "LegalEntity",
        action: "Source corporate client",
        detail: "LEI: CORP-A, Jurisdiction: Delaware, Tier-2 client",
        color: "#60a5fa",
      },
      {
        step: 2,
        node: "Account: ACC-APEX-001",
        nodeType: "Account",
        action: "[:HAS_ACCOUNT] → originating account",
        detail: "$2.8M outflow in 3 tranches < $1M each (structuring pattern)",
        color: "#34d399",
      },
      {
        step: 3,
        node: "Transaction ×3",
        nodeType: "Transaction",
        action: "[:INITIATED] → 3 transactions over 72hrs",
        detail: "$980K, $920K, $900K — below CTR threshold ⚠️",
        color: "#f87171",
      },
      {
        step: 4,
        node: "Account: ACC-VENDOR-LTD",
        nodeType: "Account",
        action: "[:CREDITED_TO] → recipient account",
        detail: "Opened 45 days ago, no prior history",
        color: "#34d399",
      },
      {
        step: 5,
        node: "LegalEntity: Vendor Ltd (BVI)",
        nodeType: "LegalEntity",
        action: "[:HAS_ACCOUNT] ← owning entity",
        detail: "Incorporated BVI 60 days ago, 1 director, nominee shareholder",
        color: "#60a5fa",
      },
      {
        step: 6,
        node: "LegalEntity: Parent Holdco (Panama)",
        nodeType: "LegalEntity",
        action: "[:SUBSIDIARY_OF] → ultimate parent",
        detail: "Panama holdco — bearer shares, no public registry",
        color: "#60a5fa",
      },
      {
        step: 7,
        node: "Country: Panama (FATF High Risk)",
        nodeType: "Country / Jurisdiction",
        action: "[:INCORPORATED_IN] → high-risk jurisdiction",
        detail: "FATF Grey List, Corruption Index 37/100 ⚠️",
        color: "#c084fc",
      },
    ],
    conclusion:
      "6-hop chain reveals: structuring below CTR threshold → newly incorporated BVI shell → Panama holdco with bearer shares → FATF high-risk jurisdiction. Escalate to AML team for SAR filing.",
    cypher_insight:
      "Transaction amount splitting + shell chain depth + jurisdiction risk creates a composite AML signal invisible to single-entity screening.",
  },
  {
    id: "ubo",
    icon: "🏛️",
    title: "Ultimate Beneficial Ownership Resolution",
    useCase: "KYC / UBO",
    scenario:
      "JPMC is onboarding a new corporate borrower. The KYC agent must resolve the true beneficial owner and check for PEP/sanctions exposure.",
    query: `MATCH path = (entity:LegalEntity {name:'Meridian Capital Ltd'})
  -[:SUBSIDIARY_OF*1..5]->(parent:LegalEntity)
  -[:HOLDS]->(trust:Trust)
  -[:BENEFICIARY_IS]->(person:Individual)
WHERE person.pepFlag = true OR person.sanctionsFlag = true
RETURN path, person.name, person.pepCategory`,
    hops: [
      {
        step: 1,
        node: "LegalEntity: Meridian Capital Ltd",
        nodeType: "LegalEntity",
        action: "Onboarding entity",
        detail: "Cayman Islands, investment holding company",
        color: "#60a5fa",
      },
      {
        step: 2,
        node: "LegalEntity: Meridian Group Holdings",
        nodeType: "LegalEntity",
        action: "[:SUBSIDIARY_OF] → direct parent (100%)",
        detail: "Luxembourg SOPARFI, nominee directors",
        color: "#60a5fa",
      },
      {
        step: 3,
        node: "LegalEntity: Atlas Global Partners LP",
        nodeType: "LegalEntity",
        action: "[:SUBSIDIARY_OF] → LP structure",
        detail: "Delaware LP, GP is Atlas GP LLC (unresolved)",
        color: "#60a5fa",
      },
      {
        step: 4,
        node: "Trust / SPV: Sovereign Family Trust",
        nodeType: "Trust / SPV",
        action: "[:HOLDS] → trust holds LP interest (78%)",
        detail: "Liechtenstein foundation, discretionary trust",
        color: "#c084fc",
      },
      {
        step: 5,
        node: "Individual: Viktor Sokolov",
        nodeType: "Individual",
        action: "[:BENEFICIARY_IS] → ultimate beneficiary",
        detail: "🚨 PEP: Former Minister of Finance, Country X. OFAC watchlist adjacent.",
        color: "#f87171",
      },
    ],
    conclusion:
      "4-tier ownership chain conceals a PEP beneficial owner. Direct screening of Meridian Capital would not surface this. Multi-hop UBO traversal is required. DECLINE onboarding / escalate to senior compliance.",
    cypher_insight:
      "Variable-length path [:SUBSIDIARY_OF*1..5] efficiently resolves arbitrary-depth ownership chains without hardcoded traversal logic.",
  },
  {
    id: "rm-intelligence",
    icon: "🤝",
    title: "Relationship Manager 360° Intelligence",
    useCase: "Relationship Banking",
    scenario:
      "An RM is preparing for a QBR with TechFlow Inc. The agent assembles the full relationship graph to surface cross-sell opportunities and hidden risks.",
    query: `MATCH (rm:RelationshipMgr {rmId:'RM-4421'})
  -[:MANAGES]->(corp:LegalEntity {name:'TechFlow Inc'})
OPTIONAL MATCH (corp)-[:SUBSIDIARY_OF*1..3]->(sub:LegalEntity)
OPTIONAL MATCH (dir:Individual)-[:DIRECTOR_OF]->(corp)
OPTIONAL MATCH (dir)-[:HAS_ACCOUNT]->(pa:Account)
OPTIONAL MATCH (pa)-[:FUNDED_BY]->(cc:CreditCard)
RETURN corp, collect(sub), collect(dir), collect(pa)`,
    hops: [
      {
        step: 1,
        node: "RelationshipMgr: Sarah Kim (RM-4421)",
        nodeType: "RelationshipMgr",
        action: "RM preparing for QBR",
        detail: "Portfolio: 23 clients, $4.2M annual revenue",
        color: "#f59e0b",
      },
      {
        step: 2,
        node: "LegalEntity: TechFlow Inc",
        nodeType: "LegalEntity",
        action: "[:MANAGES] → primary corporate client",
        detail: "Revenue Tier 1, Products: Revolving Credit, FX, Cash Mgmt",
        color: "#60a5fa",
      },
      {
        step: 3,
        node: "LegalEntity: TechFlow EU GmbH (subsidiary)",
        nodeType: "LegalEntity",
        action: "[:SUBSIDIARY_OF] ← subsidiary entity",
        detail: "German GmbH — NO JPMC account ⚡ Opportunity",
        color: "#34d399",
      },
      {
        step: 4,
        node: "Individual: James Park (CFO)",
        nodeType: "Individual",
        action: "[:DIRECTOR_OF] ← CFO of TechFlow",
        detail: "NW ~$12M, JPMC checking + 1 card only",
        color: "#f59e0b",
      },
      {
        step: 5,
        node: "Account: Personal Checking (James Park)",
        nodeType: "Account",
        action: "[:HAS_ACCOUNT] → personal account",
        detail: "Avg balance $340K — no investment account, no private banking ⚡",
        color: "#34d399",
      },
      {
        step: 6,
        node: "Product Gap Analysis",
        nodeType: "Product",
        action: "Reasoning: missing products surfaced",
        detail: "⚡ Private Banking referral | ⚡ TechFlow EU treasury account | ⚡ Interest Rate Swap for EUR exposure",
        color: "#34d399",
      },
    ],
    conclusion:
      "Multi-hop traversal surfaces 3 actionable opportunities: (1) Private Banking referral for CFO, (2) TechFlow EU has no JPMC account — treasury product pitch, (3) EUR subsidiary creates natural FX/IRS cross-sell. Estimated incremental revenue: $280K.",
    cypher_insight:
      "OPTIONAL MATCH allows the agent to collect partial relationship data without failing — critical for real-world enterprise graphs with incomplete data.",
  },
  {
    id: "credit-contagion",
    icon: "📉",
    title: "Credit Risk Contagion Analysis",
    useCase: "Credit Risk",
    scenario:
      "AutoParts Corp misses a loan covenant. The risk agent must calculate total JPMC exposure across all related entities and shared collateral.",
    query: `MATCH (corp:LegalEntity {name:'AutoParts Corp'})
  -[:HAS_ACCOUNT]->(acc:Account)
  -[:INITIATED]->(t:Transaction)
  <-[:FUNDED_BY]-(facility:Loan)
  -[*1..2]-(related:LegalEntity)
  -[:HAS_ACCOUNT]->(rAcc:Account)
WHERE related.leiCode <> corp.leiCode
RETURN related.name, sum(rAcc.exposure) as totalExposure`,
    hops: [
      {
        step: 1,
        node: "LegalEntity: AutoParts Corp",
        nodeType: "LegalEntity",
        action: "Covenant breach trigger",
        detail: "EBITDA covenant breach, leverage 6.2x vs 5.5x limit",
        color: "#f87171",
      },
      {
        step: 2,
        node: "Loan: $120M Revolving Credit Facility",
        nodeType: "Loan / Mortgage",
        action: "[:FUNDED_BY] — primary exposure",
        detail: "$87M drawn, JPMC lead arranger (30% hold = $26M)",
        color: "#34d399",
      },
      {
        step: 3,
        node: "LegalEntity: AutoParts Holdings (Parent)",
        nodeType: "LegalEntity",
        action: "[:SUBSIDIARY_OF] → guarantor entity",
        detail: "Cross-default guarantee on parent — triggers $45M term loan",
        color: "#60a5fa",
      },
      {
        step: 4,
        node: "LegalEntity: FastGear Ltd (Sister Co)",
        nodeType: "LegalEntity",
        action: "[:SUBSIDIARY_OF] ← same parent — shared collateral",
        detail: "FastGear's real estate pledged as collateral for AutoParts loan",
        color: "#60a5fa",
      },
      {
        step: 5,
        node: "Account: FastGear Operating Account",
        nodeType: "Account",
        action: "[:HAS_ACCOUNT] — operational disruption risk",
        detail: "Daily cash sweep — possible freeze under cross-default ⚠️",
        color: "#34d399",
      },
    ],
    conclusion:
      "Covenant breach on $87M facility triggers cross-default on $45M parent loan + freezes FastGear collateral. Total group exposure: $132M. Risk team must convene within 24hrs. Collateral value reassessment required.",
    cypher_insight:
      "Graph traversal across guarantee structures and shared collateral reveals 3× the apparent exposure — linear data models cannot represent this topology.",
  },
  {
    id: "sanctions-network",
    icon: "🚫",
    title: "Sanctions Network Screening",
    useCase: "Sanctions & PEP",
    scenario:
      "A wire transfer is flagged. The compliance agent must determine if any node in the full payment network is sanctions-adjacent within 2 hops.",
    query: `MATCH path = (sender:Individual)
  -[:HAS_ACCOUNT]->(:Account)
  -[:INITIATED]->(t:Transaction {txnId:'TXN-8821'})
  -[:CREDITED_TO]->(:Account)
  <-[:HAS_ACCOUNT]-(recv:LegalEntity)
  -[:ASSOCIATED_WITH*1..2]->(risk:Individual)
WHERE risk.sanctionsFlag = true OR risk.pepFlag = true
RETURN path, risk.name, risk.sanctionsSource`,
    hops: [
      {
        step: 1,
        node: "Individual: Ahmed Al-Rashid",
        nodeType: "Individual",
        action: "Wire sender — clean, verified KYC",
        detail: "London resident, clean history, UAE passport",
        color: "#f59e0b",
      },
      {
        step: 2,
        node: "Transaction: TXN-8821 ($350K)",
        nodeType: "Transaction",
        action: "[:INITIATED] → payment flagged for review",
        detail: "Destination: Dubai correspondent bank",
        color: "#f87171",
      },
      {
        step: 3,
        node: "LegalEntity: Gulf Trading & Commerce LLC",
        nodeType: "LegalEntity",
        action: "[:HAS_ACCOUNT] ← recipient entity",
        detail: "Dubai, clean OFAC direct screen — PASSES initial check",
        color: "#60a5fa",
      },
      {
        step: 4,
        node: "Individual: Khalid Bin Saud (Director)",
        nodeType: "Individual",
        action: "[:DIRECTOR_OF] ← board director",
        detail: "One hop from Gulf Trading — not sanctioned directly",
        color: "#f59e0b",
      },
      {
        step: 5,
        node: "Individual: 🚨 Tariq Al-Mufti (OFAC SDN)",
        nodeType: "Individual",
        action: "[:ASSOCIATED_WITH] ← business associate of Khalid",
        detail: "🚨 OFAC SDN List — designated 2023. 2 hops from transaction.",
        color: "#f87171",
      },
    ],
    conclusion:
      "Direct OFAC screen on Gulf Trading: PASS. 2-hop network screen: FAIL — director's associate is OFAC SDN. Block transaction, file OFAC inquiry. Standard name-screening would have released this payment.",
    cypher_insight:
      "[:ASSOCIATED_WITH*1..2] expands the screening perimeter beyond direct parties — the critical innovation over traditional watchlist screening.",
  },
];

// ─── COMPONENTS ───────────────────────────────────────────────────────────────

const urgencyColors = { CRITICAL: "#f87171", HIGH: "#fbbf24", MEDIUM: "#34d399" };

function UseCasesTab() {
  const [active, setActive] = useState(null);
  return (
    <div style={{ padding: "32px 0" }}>
      <div style={{ marginBottom: 28 }}>
        <div style={{ fontFamily: "'Courier New', monospace", fontSize: 11, color: "#64748b", letterSpacing: "0.15em", marginBottom: 8 }}>
          ENTERPRISE USE CASE INVENTORY — JPMC FINANCIAL SERVICES
        </div>
        <div style={{ fontSize: 28, fontWeight: 700, color: "#e2e8f0", fontFamily: "'Georgia', serif", lineHeight: 1.2 }}>
          10 High-Value Graph Use Cases
        </div>
        <div style={{ color: "#64748b", fontSize: 14, marginTop: 8 }}>
          Each use case requires multi-hop graph traversal — impossible with traditional relational approaches
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 16 }}>
        {USE_CASES.map((uc) => (
          <div
            key={uc.id}
            onClick={() => setActive(active === uc.id ? null : uc.id)}
            style={{
              background: active === uc.id ? "rgba(96,165,250,0.08)" : "rgba(15,23,42,0.6)",
              border: `1px solid ${active === uc.id ? "#3b82f6" : "rgba(51,65,85,0.8)"}`,
              borderRadius: 10,
              padding: "18px 20px",
              cursor: "pointer",
              transition: "all 0.2s",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }}>
              <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                <span style={{ fontSize: 22 }}>{uc.icon}</span>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: "#e2e8f0" }}>{uc.title}</div>
                  <div style={{ fontSize: 10, color: "#64748b", fontFamily: "monospace", letterSpacing: "0.1em" }}>
                    {uc.category}
                  </div>
                </div>
              </div>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 4 }}>
                <span
                  style={{
                    fontSize: 9,
                    fontFamily: "monospace",
                    fontWeight: 700,
                    color: urgencyColors[uc.urgency],
                    background: `${urgencyColors[uc.urgency]}18`,
                    border: `1px solid ${urgencyColors[uc.urgency]}40`,
                    borderRadius: 3,
                    padding: "2px 6px",
                    letterSpacing: "0.1em",
                  }}
                >
                  {uc.urgency}
                </span>
                <span style={{ fontSize: 10, color: "#475569", fontFamily: "monospace" }}>{uc.hops} hops</span>
              </div>
            </div>
            {active === uc.id && (
              <div style={{ marginTop: 10, paddingTop: 10, borderTop: "1px solid rgba(51,65,85,0.5)" }}>
                <div style={{ fontSize: 12, color: "#94a3b8", lineHeight: 1.6, marginBottom: 8 }}>{uc.description}</div>
                <div
                  style={{
                    fontFamily: "monospace",
                    fontSize: 11,
                    color: "#34d399",
                    background: "rgba(52,211,153,0.06)",
                    border: "1px solid rgba(52,211,153,0.2)",
                    borderRadius: 4,
                    padding: "6px 10px",
                  }}
                >
                  💰 {uc.value}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── GRAPH VISUAL DATA ────────────────────────────────────────────────────────
const GROUP_META = {
  "People & Identity":        { color: "#f59e0b", short: "P&I" },
  "Corporate & Legal Entities": { color: "#60a5fa", short: "Corp" },
  "Accounts & Products":      { color: "#34d399", short: "Acc" },
  "Transactions & Events":    { color: "#f87171", short: "Txn" },
  "Operational Context":      { color: "#c084fc", short: "Ops" },
};

// Build flat node list with group metadata
const GRAPH_NODES = NODE_GROUPS.flatMap((g) =>
  g.nodes.map((n) => ({
    id: n.label,
    group: g.group,
    color: g.color,
    props: n.props,
  }))
);

// Build edge list (deduplicated by from+to+rel)
const GRAPH_EDGES = RELATIONSHIPS.map((r, i) => ({
  id: i,
  source: r.from,
  target: r.to,
  rel: r.rel,
  props: r.props,
}));

function GraphModelTab() {
  const svgRef = useRef(null);
  const containerRef = useRef(null);
  const simRef = useRef(null);
  const [selectedNode, setSelectedNode] = useState(null);
  const [hoveredEdge, setHoveredEdge]   = useState(null);
  const [dimensions, setDimensions]     = useState({ w: 900, h: 620 });
  const [activeFilter, setActiveFilter] = useState(null);

  // Measure container
  useEffect(() => {
    if (!containerRef.current) return;
    const ro = new ResizeObserver((entries) => {
      const { width } = entries[0].contentRect;
      setDimensions({ w: Math.max(width, 600), h: 640 });
    });
    ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, []);

  // Build & run D3 simulation
  useEffect(() => {
    const { w, h } = dimensions;
    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    // defs: arrowheads per group color
    const defs = svg.append("defs");
    Object.values(GROUP_META).forEach(({ color }) => {
      const safeId = color.replace("#", "arrow-");
      defs.append("marker")
        .attr("id", safeId)
        .attr("viewBox", "0 -4 10 8")
        .attr("refX", 26)
        .attr("refY", 0)
        .attr("markerWidth", 6)
        .attr("markerHeight", 6)
        .attr("orient", "auto")
        .append("path")
        .attr("d", "M0,-4L10,0L0,4")
        .attr("fill", color)
        .attr("opacity", 0.7);
    });
    // default arrow
    defs.append("marker")
      .attr("id", "arrow-default")
      .attr("viewBox", "0 -4 10 8")
      .attr("refX", 26).attr("refY", 0)
      .attr("markerWidth", 6).attr("markerHeight", 6)
      .attr("orient", "auto")
      .append("path").attr("d", "M0,-4L10,0L0,4")
      .attr("fill", "#334155").attr("opacity", 0.8);

    // Zoom layer
    const g = svg.append("g");
    svg.call(
      d3.zoom().scaleExtent([0.3, 3]).on("zoom", (event) => {
        g.attr("transform", event.transform);
      })
    );

    // Deep-copy nodes & edges for simulation
    const nodes = GRAPH_NODES.map((n) => ({ ...n }));
    const nodeById = Object.fromEntries(nodes.map((n) => [n.id, n]));
    const edges = GRAPH_EDGES
      .filter((e) => nodeById[e.source] && nodeById[e.target])
      .map((e) => ({ ...e, source: nodeById[e.source], target: nodeById[e.target] }));

    // Group-based initial positions (soft clustering)
    const groupCenters = {
      "People & Identity":          { x: w * 0.22, y: h * 0.25 },
      "Corporate & Legal Entities": { x: w * 0.5,  y: h * 0.2  },
      "Accounts & Products":        { x: w * 0.78, y: h * 0.28 },
      "Transactions & Events":      { x: w * 0.65, y: h * 0.72 },
      "Operational Context":        { x: w * 0.28, y: h * 0.75 },
    };
    nodes.forEach((n) => {
      const c = groupCenters[n.group];
      n.x = c.x + (Math.random() - 0.5) * 80;
      n.y = c.y + (Math.random() - 0.5) * 80;
    });

    // Simulation
    const sim = d3.forceSimulation(nodes)
      .force("link", d3.forceLink(edges).id((d) => d.id).distance(130).strength(0.4))
      .force("charge", d3.forceManyBody().strength(-320))
      .force("collide", d3.forceCollide(40))
      .force("groupX", d3.forceX((d) => groupCenters[d.group].x).strength(0.12))
      .force("groupY", d3.forceY((d) => groupCenters[d.group].y).strength(0.12))
      .alphaDecay(0.025);
    simRef.current = sim;

    // Edges
    const linkG = g.append("g").attr("class", "links");
    const link = linkG.selectAll("g").data(edges).join("g");

    const path = link.append("path")
      .attr("fill", "none")
      .attr("stroke", (d) => GROUP_META[d.source.group]?.color || "#334155")
      .attr("stroke-width", 1.5)
      .attr("stroke-opacity", 0.35)
      .attr("marker-end", (d) => {
        const c = GROUP_META[d.source.group]?.color || "";
        const id = c ? c.replace("#", "arrow-") : "arrow-default";
        return `url(#${id})`;
      });

    // Edge labels
    const edgeLabelGroup = link.append("g");
    edgeLabelGroup.append("rect")
      .attr("rx", 3).attr("ry", 3)
      .attr("fill", "rgba(2,8,24,0.85)")
      .attr("stroke", "rgba(51,65,85,0.4)")
      .attr("stroke-width", 0.5)
      .attr("width", 0).attr("height", 0); // sized dynamically
    const edgeLabel = edgeLabelGroup.append("text")
      .attr("font-size", 8)
      .attr("font-family", "monospace")
      .attr("fill", "#64748b")
      .attr("text-anchor", "middle")
      .attr("dominant-baseline", "middle")
      .text((d) => d.rel);

    // Nodes
    const nodeG = g.append("g").attr("class", "nodes");
    const node = nodeG.selectAll("g").data(nodes).join("g")
      .attr("cursor", "pointer")
      .call(
        d3.drag()
          .on("start", (event, d) => {
            if (!event.active) sim.alphaTarget(0.3).restart();
            d.fx = d.x; d.fy = d.y;
          })
          .on("drag", (event, d) => { d.fx = event.x; d.fy = event.y; })
          .on("end", (event, d) => {
            if (!event.active) sim.alphaTarget(0);
            d.fx = null; d.fy = null;
          })
      )
      .on("click", (event, d) => {
        event.stopPropagation();
        setSelectedNode((prev) => (prev?.id === d.id ? null : d));
      });

    // Glow filter
    const glowFilter = defs.append("filter").attr("id", "glow");
    glowFilter.append("feGaussianBlur").attr("stdDeviation", "3").attr("result", "coloredBlur");
    const feMerge = glowFilter.append("feMerge");
    feMerge.append("feMergeNode").attr("in", "coloredBlur");
    feMerge.append("feMergeNode").attr("in", "SourceGraphic");

    // Outer ring (group color, dim)
    node.append("circle")
      .attr("r", 22)
      .attr("fill", "none")
      .attr("stroke", (d) => d.color)
      .attr("stroke-width", 1)
      .attr("stroke-opacity", 0.25);

    // Inner fill
    node.append("circle")
      .attr("r", 18)
      .attr("fill", (d) => d.color + "18")
      .attr("stroke", (d) => d.color)
      .attr("stroke-width", 1.8)
      .attr("stroke-opacity", 0.8);

    // Label text (word-wrapped manually)
    node.each(function(d) {
      const words = d.id.split(/[\s/]/);
      const el = d3.select(this);
      if (words.length === 1) {
        el.append("text")
          .attr("text-anchor", "middle")
          .attr("dominant-baseline", "middle")
          .attr("font-size", words[0].length > 9 ? 7 : 8.5)
          .attr("font-family", "monospace")
          .attr("font-weight", "700")
          .attr("fill", d.color)
          .text(d.id);
      } else {
        const g2 = el.append("g");
        words.slice(0, 2).forEach((w, i) => {
          g2.append("text")
            .attr("text-anchor", "middle")
            .attr("x", 0)
            .attr("y", words.length === 2 ? (i === 0 ? -5 : 6) : (i - 1) * 10)
            .attr("font-size", 7.5)
            .attr("font-family", "monospace")
            .attr("font-weight", "700")
            .attr("fill", d.color)
            .text(w.length > 10 ? w.slice(0, 9) + "…" : w);
        });
      }
    });

    // Tick
    sim.on("tick", () => {
      path.attr("d", (d) => {
        const dx = d.target.x - d.source.x;
        const dy = d.target.y - d.source.y;
        const dr = Math.sqrt(dx * dx + dy * dy);
        // slight curve
        return `M${d.source.x},${d.source.y}A${dr * 1.4},${dr * 1.4} 0 0,1 ${d.target.x},${d.target.y}`;
      });

      edgeLabelGroup.attr("transform", (d) => {
        const mx = (d.source.x + d.target.x) / 2;
        const my = (d.source.y + d.target.y) / 2;
        return `translate(${mx},${my})`;
      });

      // size bg rect to text
      edgeLabelGroup.each(function() {
        const text = d3.select(this).select("text");
        const rect = d3.select(this).select("rect");
        try {
          const bb = text.node().getBBox();
          rect
            .attr("x", bb.x - 3).attr("y", bb.y - 2)
            .attr("width", bb.width + 6).attr("height", bb.height + 4);
        } catch(e) {}
      });

      node.attr("transform", (d) => `translate(${d.x},${d.y})`);
    });

    // Click on background deselects
    svg.on("click", () => setSelectedNode(null));

    return () => { sim.stop(); };
  }, [dimensions]);

  // Highlight on filter change
  useEffect(() => {
    const svg = d3.select(svgRef.current);
    svg.selectAll(".nodes g circle:nth-child(2)").attr("fill-opacity", (d) => {
      if (!activeFilter) return 0.12;
      return d?.group === activeFilter ? 0.3 : 0.04;
    });
    svg.selectAll(".nodes g circle:nth-child(1)").attr("stroke-opacity", (d) => {
      if (!activeFilter) return 0.25;
      return d?.group === activeFilter ? 0.6 : 0.08;
    });
    svg.selectAll(".links path").attr("stroke-opacity", (d) => {
      if (!activeFilter) return 0.35;
      return d?.source?.group === activeFilter || d?.target?.group === activeFilter ? 0.7 : 0.07;
    });
  }, [activeFilter]);

  return (
    <div style={{ padding: "32px 0" }}>
      {/* Header */}
      <div style={{ marginBottom: 20 }}>
        <div style={{ fontFamily: "'Courier New', monospace", fontSize: 11, color: "#64748b", letterSpacing: "0.15em", marginBottom: 8 }}>
          PROPERTY GRAPH DATA MODEL — NEO4J SCHEMA
        </div>
        <div style={{ fontSize: 28, fontWeight: 700, color: "#e2e8f0", fontFamily: "'Georgia', serif", lineHeight: 1.2 }}>
          Enterprise Knowledge Graph
        </div>
        <div style={{ color: "#64748b", fontSize: 14, marginTop: 8 }}>
          Interactive schema — drag nodes · scroll to zoom · click to inspect · filter by domain
        </div>
      </div>

      {/* Group filter pills */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 16 }}>
        {Object.entries(GROUP_META).map(([group, { color }]) => (
          <button
            key={group}
            onClick={() => setActiveFilter((f) => (f === group ? null : group))}
            style={{
              background: activeFilter === group ? color + "20" : "rgba(15,23,42,0.6)",
              border: `1px solid ${activeFilter === group ? color : "rgba(51,65,85,0.5)"}`,
              borderRadius: 20,
              padding: "5px 12px",
              cursor: "pointer",
              fontSize: 11,
              color: activeFilter === group ? color : "#64748b",
              fontFamily: "monospace",
              display: "flex", alignItems: "center", gap: 6,
              transition: "all 0.15s",
            }}
          >
            <span style={{ width: 7, height: 7, borderRadius: "50%", background: color, display: "inline-block" }} />
            {group}
          </button>
        ))}
        {activeFilter && (
          <button
            onClick={() => setActiveFilter(null)}
            style={{ background: "none", border: "1px solid rgba(51,65,85,0.4)", borderRadius: 20, padding: "5px 12px", cursor: "pointer", fontSize: 11, color: "#475569", fontFamily: "monospace" }}
          >
            ✕ clear
          </button>
        )}
      </div>

      {/* Graph canvas + info panel side-by-side */}
      <div style={{ display: "flex", gap: 16, alignItems: "flex-start" }}>
        {/* SVG canvas */}
        <div
          ref={containerRef}
          style={{
            flex: 1,
            background: "rgba(2,8,24,0.7)",
            border: "1px solid rgba(51,65,85,0.5)",
            borderRadius: 12,
            overflow: "hidden",
            position: "relative",
          }}
        >
          <svg
            ref={svgRef}
            width={dimensions.w}
            height={dimensions.h}
            style={{ display: "block", width: "100%", height: dimensions.h }}
          />
          {/* Zoom hint */}
          <div style={{
            position: "absolute", bottom: 12, right: 14,
            fontSize: 10, color: "#334155", fontFamily: "monospace",
            pointerEvents: "none",
          }}>
            scroll to zoom · drag to pan · drag nodes
          </div>
          {/* Stats badge */}
          <div style={{
            position: "absolute", top: 12, left: 14,
            display: "flex", gap: 8,
          }}>
            {[
              { label: "nodes", val: GRAPH_NODES.length },
              { label: "rel types", val: GRAPH_EDGES.length },
            ].map(({ label, val }) => (
              <div key={label} style={{
                background: "rgba(2,8,24,0.85)", border: "1px solid rgba(51,65,85,0.5)",
                borderRadius: 4, padding: "4px 10px", fontSize: 10, fontFamily: "monospace", color: "#475569",
              }}>
                <span style={{ color: "#93c5fd", fontWeight: 700 }}>{val}</span> {label}
              </div>
            ))}
          </div>
        </div>

        {/* Info panel */}
        <div style={{ width: 260, flexShrink: 0, display: "flex", flexDirection: "column", gap: 12 }}>
          {/* Selected node details */}
          {selectedNode ? (
            <div style={{
              background: "rgba(15,23,42,0.9)",
              border: `1px solid ${selectedNode.color}50`,
              borderRadius: 10, padding: "16px 18px",
            }}>
              <div style={{ fontSize: 9, fontFamily: "monospace", color: selectedNode.color, letterSpacing: "0.12em", marginBottom: 10 }}>
                ◆ NODE LABEL
              </div>
              <div style={{ fontSize: 16, fontWeight: 700, color: selectedNode.color, fontFamily: "monospace", marginBottom: 4 }}>
                ({selectedNode.id})
              </div>
              <div style={{ fontSize: 10, color: "#475569", marginBottom: 14 }}>{selectedNode.group}</div>
              <div style={{ fontSize: 9, fontFamily: "monospace", color: "#475569", letterSpacing: "0.1em", marginBottom: 8 }}>
                PROPERTIES
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                {selectedNode.props.map((p) => (
                  <div key={p} style={{
                    fontFamily: "monospace", fontSize: 11, color: "#94a3b8",
                    background: "rgba(51,65,85,0.25)", borderRadius: 4, padding: "4px 8px",
                    display: "flex", alignItems: "center", gap: 6,
                  }}>
                    <span style={{ color: selectedNode.color, opacity: 0.5 }}>·</span>
                    {p}
                  </div>
                ))}
              </div>
              <div style={{ marginTop: 14, paddingTop: 12, borderTop: "1px solid rgba(51,65,85,0.4)" }}>
                <div style={{ fontSize: 9, fontFamily: "monospace", color: "#475569", letterSpacing: "0.1em", marginBottom: 8 }}>
                  RELATIONSHIPS
                </div>
                {RELATIONSHIPS.filter((r) => r.from === selectedNode.id || r.to === selectedNode.id)
                  .map((r, i) => (
                    <div key={i} style={{ fontSize: 10, fontFamily: "monospace", color: "#64748b", marginBottom: 4, lineHeight: 1.5 }}>
                      {r.from === selectedNode.id ? (
                        <>
                          <span style={{ color: "#fbbf24" }}>→</span>{" "}
                          <span style={{ color: "#fbbf24" }}>[{r.rel}]</span>{" "}
                          <span style={{ color: "#60a5fa" }}>{r.to}</span>
                        </>
                      ) : (
                        <>
                          <span style={{ color: "#94a3b8" }}>←</span>{" "}
                          <span style={{ color: "#fbbf24" }}>[{r.rel}]</span>{" "}
                          <span style={{ color: "#60a5fa" }}>{r.from}</span>
                        </>
                      )}
                    </div>
                  ))}
              </div>
            </div>
          ) : (
            <div style={{
              background: "rgba(15,23,42,0.7)",
              border: "1px solid rgba(51,65,85,0.4)",
              borderRadius: 10, padding: "16px 18px",
            }}>
              <div style={{ fontSize: 9, fontFamily: "monospace", color: "#334155", letterSpacing: "0.1em", marginBottom: 10 }}>
                ◆ NODE INSPECTOR
              </div>
              <div style={{ fontSize: 12, color: "#334155", lineHeight: 1.6 }}>
                Click any node in the graph to inspect its properties and relationships
              </div>
            </div>
          )}

          {/* Legend */}
          <div style={{
            background: "rgba(15,23,42,0.7)",
            border: "1px solid rgba(51,65,85,0.4)",
            borderRadius: 10, padding: "14px 16px",
          }}>
            <div style={{ fontSize: 9, fontFamily: "monospace", color: "#475569", letterSpacing: "0.1em", marginBottom: 10 }}>
              DOMAIN GROUPS
            </div>
            {Object.entries(GROUP_META).map(([group, { color }]) => {
              const count = NODE_GROUPS.find((g) => g.group === group)?.nodes.length || 0;
              return (
                <div key={group} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 7 }}>
                  <div style={{ width: 26, height: 26, borderRadius: "50%", background: color + "18", border: `1.5px solid ${color}`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                    <div style={{ width: 8, height: 8, borderRadius: "50%", background: color }} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 10, color: color, fontFamily: "monospace", fontWeight: 600 }}>{group}</div>
                    <div style={{ fontSize: 9, color: "#334155" }}>{count} node labels</div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Relationship count */}
          <div style={{
            background: "rgba(15,23,42,0.7)",
            border: "1px solid rgba(51,65,85,0.4)",
            borderRadius: 10, padding: "14px 16px",
          }}>
            <div style={{ fontSize: 9, fontFamily: "monospace", color: "#475569", letterSpacing: "0.1em", marginBottom: 10 }}>
              RELATIONSHIP TYPES
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
              {RELATIONSHIPS.map((r, i) => (
                <div key={i} style={{ fontSize: 9, fontFamily: "monospace", color: "#334155", display: "flex", alignItems: "center", gap: 4 }}>
                  <span style={{ color: "#1e3a8a" }}>·</span>
                  <span style={{ color: "#fbbf24", opacity: 0.7 }}>{r.rel}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function HopChain({ hops }) {
  return (
    <div style={{ marginTop: 20 }}>
      {hops.map((hop, i) => (
        <div key={hop.step} style={{ display: "flex", gap: 0, marginBottom: 0 }}>
          {/* connector */}
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: 40, flexShrink: 0 }}>
            <div
              style={{
                width: 28,
                height: 28,
                borderRadius: "50%",
                background: hop.color + "22",
                border: `2px solid ${hop.color}`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 11,
                fontWeight: 700,
                color: hop.color,
                fontFamily: "monospace",
                flexShrink: 0,
              }}
            >
              {hop.step}
            </div>
            {i < hops.length - 1 && (
              <div style={{ width: 2, flex: 1, minHeight: 20, background: `linear-gradient(${hop.color}80, ${hops[i+1].color}40)`, marginTop: 2, marginBottom: 2 }} />
            )}
          </div>
          {/* content */}
          <div style={{ flex: 1, paddingLeft: 14, paddingBottom: 18 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: hop.color, fontFamily: "monospace" }}>{hop.node}</div>
            <div style={{ fontSize: 11, color: "#94a3b8", marginTop: 2, fontFamily: "monospace", fontStyle: "italic" }}>{hop.action}</div>
            <div
              style={{
                fontSize: 11,
                color: "#64748b",
                marginTop: 4,
                background: "rgba(15,23,42,0.6)",
                border: "1px solid rgba(30,41,59,0.6)",
                borderRadius: 4,
                padding: "4px 8px",
              }}
            >
              {hop.detail}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function MultiHopTab() {
  const [active, setActive] = useState("fraud-ring");
  const ex = MULTIHOP_EXAMPLES.find((e) => e.id === active);

  return (
    <div style={{ padding: "32px 0" }}>
      <div style={{ marginBottom: 24 }}>
        <div style={{ fontFamily: "'Courier New', monospace", fontSize: 11, color: "#64748b", letterSpacing: "0.15em", marginBottom: 8 }}>
          AGENTIC MULTI-HOP REASONING — GRAPH TRAVERSAL EXAMPLES
        </div>
        <div style={{ fontSize: 28, fontWeight: 700, color: "#e2e8f0", fontFamily: "'Georgia', serif", lineHeight: 1.2 }}>
          6 Reasoning Chains
        </div>
        <div style={{ color: "#64748b", fontSize: 14, marginTop: 8 }}>
          Each chain shows how an AI agent traverses the enterprise knowledge graph to reach a decision
        </div>
      </div>

      {/* Selector */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 28 }}>
        {MULTIHOP_EXAMPLES.map((e) => (
          <button
            key={e.id}
            onClick={() => setActive(e.id)}
            style={{
              background: active === e.id ? "rgba(96,165,250,0.15)" : "rgba(15,23,42,0.6)",
              border: `1px solid ${active === e.id ? "#3b82f6" : "rgba(51,65,85,0.6)"}`,
              borderRadius: 6,
              padding: "7px 14px",
              cursor: "pointer",
              fontSize: 12,
              color: active === e.id ? "#93c5fd" : "#64748b",
              fontFamily: "monospace",
              display: "flex",
              gap: 6,
              alignItems: "center",
            }}
          >
            <span>{e.icon}</span> {e.title}
          </button>
        ))}
      </div>

      {ex && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24 }}>
          {/* Left: Chain */}
          <div>
            <div
              style={{
                background: "rgba(15,23,42,0.7)",
                border: "1px solid rgba(51,65,85,0.7)",
                borderRadius: 12,
                padding: "20px 22px",
              }}
            >
              <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 6 }}>
                <span style={{ fontSize: 20 }}>{ex.icon}</span>
                <div>
                  <div style={{ fontSize: 15, fontWeight: 700, color: "#e2e8f0" }}>{ex.title}</div>
                  <div style={{ fontSize: 10, color: "#475569", fontFamily: "monospace", letterSpacing: "0.08em" }}>{ex.useCase} · {ex.hops.length} hops</div>
                </div>
              </div>
              <div style={{ fontSize: 12, color: "#64748b", lineHeight: 1.6, marginBottom: 16, borderBottom: "1px solid rgba(30,41,59,0.8)", paddingBottom: 14 }}>
                {ex.scenario}
              </div>
              <HopChain hops={ex.hops} />
            </div>
          </div>

          {/* Right: Query + Conclusion */}
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {/* Cypher Query */}
            <div
              style={{
                background: "rgba(0,0,0,0.5)",
                border: "1px solid rgba(51,65,85,0.5)",
                borderRadius: 10,
                padding: "16px 18px",
              }}
            >
              <div style={{ fontFamily: "monospace", fontSize: 10, color: "#475569", marginBottom: 10, letterSpacing: "0.1em" }}>
                // CYPHER QUERY — NEO4J
              </div>
              <pre
                style={{
                  fontSize: 11,
                  fontFamily: "'Courier New', monospace",
                  color: "#94a3b8",
                  lineHeight: 1.7,
                  whiteSpace: "pre-wrap",
                  margin: 0,
                }}
              >
                {ex.query
                  .split("\n")
                  .map((line, i) => {
                    const keywords = ["MATCH", "WHERE", "RETURN", "OPTIONAL", "WITH", "ORDER", "CALL"];
                    const funcs = ["count", "sum", "collect"];
                    let colored = line;
                    return (
                      <div key={i}>
                        {line.split(/\b/).map((word, j) => {
                          if (keywords.includes(word.trim()))
                            return <span key={j} style={{ color: "#f59e0b", fontWeight: 700 }}>{word}</span>;
                          if (funcs.includes(word.toLowerCase()))
                            return <span key={j} style={{ color: "#60a5fa" }}>{word}</span>;
                          if (word.startsWith(":") || word.startsWith("[:"))
                            return <span key={j} style={{ color: "#34d399" }}>{word}</span>;
                          if (word.startsWith("'") || word.startsWith('"'))
                            return <span key={j} style={{ color: "#fca5a5" }}>{word}</span>;
                          return <span key={j}>{word}</span>;
                        })}
                      </div>
                    );
                  })}
              </pre>
            </div>

            {/* Cypher Insight */}
            <div
              style={{
                background: "rgba(96,165,250,0.06)",
                border: "1px solid rgba(96,165,250,0.2)",
                borderRadius: 8,
                padding: "12px 16px",
              }}
            >
              <div style={{ fontSize: 10, fontFamily: "monospace", color: "#3b82f6", letterSpacing: "0.1em", marginBottom: 6 }}>
                ◆ GRAPH REASONING INSIGHT
              </div>
              <div style={{ fontSize: 12, color: "#93c5fd", lineHeight: 1.6 }}>{ex.cypher_insight}</div>
            </div>

            {/* Conclusion */}
            <div
              style={{
                background: "rgba(248,113,113,0.06)",
                border: "1px solid rgba(248,113,113,0.25)",
                borderRadius: 8,
                padding: "14px 16px",
              }}
            >
              <div style={{ fontSize: 10, fontFamily: "monospace", color: "#f87171", letterSpacing: "0.1em", marginBottom: 8 }}>
                ► AGENT DECISION OUTPUT
              </div>
              <div style={{ fontSize: 12, color: "#fca5a5", lineHeight: 1.7 }}>{ex.conclusion}</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── MAIN APP ─────────────────────────────────────────────────────────────────
export default function App() {
  const [tab, setTab] = useState(0);

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#020818",
        backgroundImage:
          "radial-gradient(ellipse at 20% 10%, rgba(30,58,138,0.25) 0%, transparent 50%), radial-gradient(ellipse at 80% 80%, rgba(30,27,75,0.2) 0%, transparent 50%)",
        fontFamily: "'Segoe UI', system-ui, sans-serif",
        color: "#e2e8f0",
      }}
    >
      {/* Header */}
      <div
        style={{
          borderBottom: "1px solid rgba(51,65,85,0.5)",
          padding: "18px 40px",
          display: "flex",
          alignItems: "center",
          gap: 16,
          background: "rgba(2,8,24,0.8)",
          backdropFilter: "blur(12px)",
          position: "sticky",
          top: 0,
          zIndex: 10,
        }}
      >
        <div
          style={{
            width: 36,
            height: 36,
            background: "linear-gradient(135deg, #1e3a8a, #1e40af)",
            borderRadius: 8,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 18,
            border: "1px solid rgba(96,165,250,0.3)",
          }}
        >
          🏦
        </div>
        <div>
          <div style={{ fontSize: 16, fontWeight: 700, color: "#e2e8f0", letterSpacing: "-0.01em" }}>
            Enterprise Graph Intelligence
          </div>
          <div style={{ fontSize: 11, color: "#475569", fontFamily: "monospace", letterSpacing: "0.1em" }}>
            JPMC · FINANCIAL SERVICES · MULTI-HOP REASONING
          </div>
        </div>
        <div style={{ marginLeft: "auto", display: "flex", gap: 8 }}>
          {["NEO4J", "GRAPH RAG", "AGENTIC AI"].map((tag) => (
            <span
              key={tag}
              style={{
                fontSize: 9,
                fontFamily: "monospace",
                color: "#475569",
                border: "1px solid rgba(51,65,85,0.6)",
                borderRadius: 3,
                padding: "3px 8px",
                letterSpacing: "0.12em",
              }}
            >
              {tag}
            </span>
          ))}
        </div>
      </div>

      {/* Tab bar */}
      <div
        style={{
          display: "flex",
          gap: 2,
          padding: "0 40px",
          borderBottom: "1px solid rgba(30,41,59,0.8)",
          background: "rgba(2,8,24,0.6)",
        }}
      >
        {TABS.map((t, i) => (
          <button
            key={t}
            onClick={() => setTab(i)}
            style={{
              background: "none",
              border: "none",
              borderBottom: `2px solid ${tab === i ? "#3b82f6" : "transparent"}`,
              padding: "14px 20px",
              color: tab === i ? "#93c5fd" : "#475569",
              fontSize: 13,
              fontWeight: tab === i ? 600 : 400,
              cursor: "pointer",
              fontFamily: "monospace",
              letterSpacing: "0.05em",
              transition: "all 0.2s",
            }}
          >
            {i === 0 ? `01 · ${t}` : i === 1 ? `02 · ${t}` : `03 · ${t}`}
          </button>
        ))}
      </div>

      {/* Content */}
      <div style={{ maxWidth: 1200, margin: "0 auto", padding: "0 40px 60px" }}>
        {tab === 0 && <UseCasesTab />}
        {tab === 1 && <GraphModelTab />}
        {tab === 2 && <MultiHopTab />}
      </div>
    </div>
  );
}