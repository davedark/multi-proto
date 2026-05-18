export type Payee = {
  id: string;
  name: string;
  sortCode: string;
  accountNumber: string;
  reference: string;
};

export const PAYEES: Payee[] = [
  {
    id: "p1",
    name: "Harper & Co Solicitors",
    sortCode: "20-45-11",
    accountNumber: "88392014",
    reference: "INV-2044",
  },
  {
    id: "p2",
    name: "Northline Utilities Ltd",
    sortCode: "40-12-76",
    accountNumber: "00981233",
    reference: "ACCT-9912",
  },
  {
    id: "p3",
    name: "Elmwood Childcare",
    sortCode: "30-98-62",
    accountNumber: "11004567",
    reference: "Fees May",
  },
  {
    id: "p4",
    name: "Cedarline IT Services",
    sortCode: "04-00-04",
    accountNumber: "22119876",
    reference: "Support Q2",
  },
  {
    id: "p5",
    name: "Riverside Lettings",
    sortCode: "60-83-71",
    accountNumber: "44500921",
    reference: "Deposit return",
  },
  {
    id: "p6",
    name: "Oak & Ash Joinery",
    sortCode: "77-22-09",
    accountNumber: "66230001",
    reference: "Kitchen phase 2",
  },
  {
    id: "p7",
    name: "Brighton Marine Club",
    sortCode: "20-76-90",
    accountNumber: "88331102",
    reference: "Membership",
  },
  {
    id: "p8",
    name: "Kingsworth Academy Trust",
    sortCode: "30-84-51",
    accountNumber: "00900344",
    reference: "Donation",
  },
  {
    id: "p9",
    name: "Lumen Analytics UK",
    sortCode: "12-34-56",
    accountNumber: "10293847",
    reference: "SaaS renewal",
  },
  {
    id: "p10",
    name: "Willowbrook Pharmacy",
    sortCode: "55-66-77",
    accountNumber: "88990011",
    reference: "Stock payment",
  },
  {
    id: "p11",
    name: "Stratford Events Co",
    sortCode: "20-11-22",
    accountNumber: "33445566",
    reference: "Event AV hire",
  },
  {
    id: "p12",
    name: "Greyfriars Maintenance",
    sortCode: "80-12-44",
    accountNumber: "55667788",
    reference: "Reactive repairs",
  },
  {
    id: "p13",
    name: "Peninsula Freight",
    sortCode: "60-60-60",
    accountNumber: "99001122",
    reference: "Freight March",
  },
  {
    id: "p14",
    name: "Meadowbank Florists",
    sortCode: "30-45-67",
    accountNumber: "12340000",
    reference: "Corporate order",
  },
  {
    id: "p15",
    name: "Highland Energy Co-op",
    sortCode: "83-91-02",
    accountNumber: "77889900",
    reference: "Tariff adjustment",
  },
];
