import type { SPV, LP, DocType } from './types'

interface BankConfig {
  bankName?: string
  bankAddress?: string
  accountNumber?: string
  routingNumber?: string
  swift?: string
  leadEmail?: string
}

export function genSubscription(spv: SPV, lp: LP): string {
  const today = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
  const shares = spv.price_per_share > 0 ? Math.floor(lp.amount / spv.price_per_share) : 0
  return `SUBSCRIPTION AGREEMENT

This Subscription Agreement (this "Agreement") is entered into as of ${today}, by and between ${spv.company}, a ${spv.state} corporation (the "Company"), and the undersigned investor ("Purchaser").

RECITALS

WHEREAS, the Company proposes to issue and sell shares of its Series ${spv.series_label} Preferred Stock (the "Shares") at a purchase price of $${spv.price_per_share.toFixed(2)} per share; and

WHEREAS, the Purchaser desires to purchase Shares on the terms set forth herein;

NOW, THEREFORE, in consideration of the mutual covenants and agreements set forth herein, the parties agree as follows:

1. SUBSCRIPTION

1.1 Purchase and Sale. Subject to the terms and conditions of this Agreement and the Series ${spv.series_label} Preferred Stock Purchase Agreement of even date herewith (the "Purchase Agreement"), Purchaser subscribes for and agrees to purchase ${shares.toLocaleString()} shares of Series ${spv.series_label} Preferred Stock at $${spv.price_per_share.toFixed(2)} per share, for an aggregate purchase price of $${lp.amount.toLocaleString()} (the "Purchase Price").

1.2 Payment. Purchaser shall pay the Purchase Price by wire transfer of immediately available funds to the account designated by the Company in writing no later than two (2) business days prior to the Closing.

1.3 SPV Participation. Purchaser acknowledges that its investment is made through ${spv.lead_entity} (the "SPV"), a special purpose vehicle organized to participate in this financing. The SPV shall be the holder of record of all Shares purchased hereunder and shall be treated as a single Purchaser for all purposes under the Purchase Agreement and related Transaction Agreements.

2. REPRESENTATIONS AND WARRANTIES OF PURCHASER

2.1 Authorization. Purchaser has full power and authority to enter into this Agreement. This Agreement constitutes the valid and legally binding obligation of Purchaser.

2.2 Purchase for Own Account. Purchaser is acquiring the Shares for its own account for investment purposes only, not with a view to any distribution within the meaning of the Securities Act of 1933, as amended (the "Securities Act").

2.3 Accredited Investor. Purchaser is an "accredited investor" within the meaning of Rule 501 of Regulation D under the Securities Act, with sufficient knowledge and experience in financial matters to evaluate the merits and risks of this investment.

2.4 Restricted Securities. Purchaser understands that the Shares have not been registered under the Securities Act or any state securities laws, and that the Shares are "restricted securities" under applicable law.

2.5 CFIUS Foreign Person Status. Purchaser represents that it [ ] is / [ ] is not a "foreign person" within the meaning of the Defense Production Act of 1950, as amended (the "DPA"), and the regulations of the Committee on Foreign Investment in the United States (CFIUS). Purchaser agrees to promptly notify the Company of any change to its status that would alter this representation.

2.6 No Conflicts. Execution, delivery, and performance of this Agreement will not result in any violation of, or conflict with, any agreement to which Purchaser is a party or any applicable law.

3. INFORMATION RIGHTS

3.1 Financial Statements. For so long as Purchaser holds Shares (directly or beneficially through the SPV), the Company shall deliver to the SPV: (a) audited annual financial statements within 180 days after fiscal year end; (b) unaudited quarterly financial statements within 45 days after each fiscal quarter end; and (c) a quarterly statement of capitalization in sufficient detail to permit calculation of percentage equity ownership.

3.2 Inspection. The SPV shall have the right, upon reasonable prior written notice, to inspect the books and records of the Company at reasonable times, provided that access to highly confidential proprietary information need not be provided.

4. RIGHT OF FIRST OFFER

If the Company proposes to offer or sell New Securities (as defined in the Purchase Agreement), the SPV (on behalf of Purchaser) shall have the right to purchase its pro rata share of such New Securities, calculated on the basis of the Shares held by the SPV relative to total outstanding shares on a fully-diluted basis.

5. TRANSFER RESTRICTIONS

5.1 Lock-Up. Without the prior written consent of the Company, Purchaser will not transfer any interest in this Agreement or the underlying Shares during the period ending 180 days following the effective date of the Company's initial public offering.

5.2 ROFR. Any proposed transfer of Purchaser's interest in the SPV is subject to the right of first refusal of the Company and the other LP investors, as set forth in the SPV's operating agreement.

6. INDEMNIFICATION

Purchaser agrees to indemnify and hold harmless the Company, the SPV, ${spv.lead_entity}, and their respective officers, directors, members, employees and agents from and against any losses, claims, damages, liabilities and expenses (including reasonable attorneys' fees) arising from any breach of any representation, warranty, covenant or agreement of Purchaser in this Agreement.

7. MISCELLANEOUS

7.1 Governing Law. This Agreement is governed by the laws of the State of ${spv.state}, without regard to its conflicts of laws principles.

7.2 Entire Agreement. This Agreement, together with the Purchase Agreement, the Investors' Rights Agreement, the Right of First Refusal and Co-Sale Agreement, the Voting Agreement, and the Certificate of Incorporation (collectively, the "Transaction Agreements"), constitute the full and entire understanding and agreement among the parties with respect to the subject matter hereof.

7.3 Counterparts; Electronic Signatures. This Agreement may be executed in counterparts. Electronic signatures are deemed valid and binding.

IN WITNESS WHEREOF, the parties have executed this Subscription Agreement as of the date first written above.

COMPANY:
${spv.company}

By: _______________________________
Name: ____________________________
Title: _____________________________

SPV / LEAD:
${spv.lead_entity}

By: _______________________________
Name: ${spv.lead_name}
Title: Managing Member

PURCHASER:
Name:  ${lp.name}
Email: ${lp.email}

Signature: ________________________
Date: _____________________________

Aggregate Purchase Price:  $${lp.amount.toLocaleString()}
Shares:  ${shares.toLocaleString()} shares of Series ${spv.series_label} Preferred Stock @ $${spv.price_per_share.toFixed(2)}/share`
}

export function genSideLetter(spv: SPV, lp: LP): string {
  const today = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
  return `SIDE LETTER — MANAGEMENT RIGHTS AND INFORMATION RIGHTS

${today}

${lp.name}
${lp.email}

Re:  Management Rights and Information Rights — ${spv.company} / ${spv.name} SPV

Dear ${lp.name.split(' ')[0]},

This letter confirms our agreement that, effective as of your purchase of shares of Series ${spv.series_label} Preferred Stock of ${spv.company}, a ${spv.state} corporation (the "Company"), through ${spv.lead_entity} (the "SPV"), you shall be entitled to the following rights in addition to any rights provided to all investors in the current financing:

1. MANAGEMENT RIGHTS

1.1 Consultation. You shall be entitled to consult with and advise management of the Company on significant business issues, including management's proposed annual operating plans. Management will meet with SPV representatives during each year at the Company's facilities at mutually agreeable times.

1.2 Information Access. You may request information at reasonable times and intervals concerning the general status of the Company's financial condition and operations, provided that access to highly confidential proprietary information need not be provided.

1.3 Board Observer Rights (if applicable). If the SPV is granted a board observer seat in connection with this financing, the SPV will share relevant board materials with investors on a confidential basis, subject to customary exclusions for attorney-client privileged matters and competitively sensitive information.

These management rights are intended to satisfy the "venture capital operating company" (VCOC) exemption under the U.S. Department of Labor plan asset regulations, 29 C.F.R. § 2510.3-101. You agree to exercise these rights on at least an annual basis.

2. INFORMATION RIGHTS

2.1 Financial Statements. The Company shall deliver (through the SPV):
   (a) Audited annual financial statements within 180 days after fiscal year end;
   (b) Unaudited quarterly statements of income and cash flows within 45 days after each quarter end;
   (c) Quarterly capitalization statements within 45 days after each quarter end; and
   (d) Monthly unaudited income statements within 30 days after each month end (if provided to Major Investors).

2.2 Termination. These information rights shall terminate upon: (i) the consummation of the Company's IPO or direct listing; (ii) a merger or consolidation of the Company where consideration is cash or publicly traded securities; or (iii) the date no shares are held by the SPV. Confidentiality obligations survive termination.

3. CFIUS

If you are a "foreign person" within the meaning of the DPA, your rights under this letter are limited such that you shall not have: (i) control over the Company as defined under CFIUS regulations; (ii) access to material nonpublic technical information; or (iii) involvement in substantive decision-making regarding U.S. critical infrastructure, critical technologies, or sensitive personal data. You agree to promptly notify the SPV if your foreign person status changes.

4. CONFIDENTIALITY

You agree to hold in strict confidence all nonpublic information received pursuant to this letter and not to use such information other than in connection with evaluating or managing your investment in the SPV.

5. MISCELLANEOUS

This letter is governed by the laws of the State of ${spv.state}. It constitutes the entire agreement between the parties with respect to the subject matter hereof and supersedes all prior understandings. This letter may be executed in counterparts; electronic signatures are valid.

Very truly yours,

${spv.lead_entity}

By: _______________________________
Name: ${spv.lead_name}
Title: Managing Member

Agreed and Accepted:

${spv.company}

By: _______________________________
Name: ____________________________
Title: _____________________________

Investor:

_______________________________
${lp.name}
${lp.email}
Date: _____________________________`
}

export function genWire(spv: SPV, lp: LP, bank: BankConfig = {}): string {
  // Parse YYYY-MM-DD without timezone conversion to avoid off-by-one day in non-UTC zones
  const [y, m, d] = spv.close_date.split('-').map(Number)
  const closeDate = new Date(y, m - 1, d).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
  const contactLine = bank.leadEmail
    ? `notify ${spv.lead_name} at ${bank.leadEmail}`
    : `notify ${spv.lead_name}`
  return `WIRE INSTRUCTIONS — ${spv.name.toUpperCase()}

Investor:          ${lp.name}
Email:             ${lp.email}
Commitment:        $${lp.amount.toLocaleString()}
SPV:               ${spv.lead_entity}
Close Date:        ${closeDate}

──────────────────────────────────────────────────
WIRE TRANSFER DETAILS
──────────────────────────────────────────────────
Beneficiary Name:     ${spv.lead_entity}
Bank Name:            ${bank.bankName ?? '[INSERT BANK NAME]'}
Bank Address:         ${bank.bankAddress ?? '[INSERT BANK ADDRESS]'}
Account Number:       ${bank.accountNumber ?? '[INSERT ACCOUNT NUMBER]'}
Routing Number (ABA): ${bank.routingNumber ?? '[INSERT ROUTING NUMBER]'}
SWIFT (international):${bank.swift ?? '[INSERT SWIFT IF APPLICABLE]'}
Reference:            ${spv.name} / ${lp.name}
──────────────────────────────────────────────────

INSTRUCTIONS

Please wire funds no later than two (2) business days prior to the scheduled closing date.

After sending the wire, ${contactLine} with:
  1. Wire confirmation number
  2. Amount sent
  3. Date of wire

This memo is for informational purposes only and does not constitute a subscription or commitment. Participation is subject to execution of the Subscription Agreement and acceptance by ${spv.lead_entity}.

NOTE: This is a confidential communication. Do not forward without authorization.`
}

export function generateDocument(type: DocType, spv: SPV, lp: LP, bank?: BankConfig): string {
  if (type === 'subscription') return genSubscription(spv, lp)
  if (type === 'sideletter') return genSideLetter(spv, lp)
  if (type === 'wire') return genWire(spv, lp, bank)
  throw new Error(`Unknown document type: ${type}`)
}
