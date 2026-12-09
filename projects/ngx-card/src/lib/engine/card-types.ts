// Card networks, ported from payment 2.4.7 (MIT, © Jesse Pollak), the
// library card.js used for detection, grouping and validation. Order and
// patterns are unchanged: detection must agree with 4.x.

export type NgxCardType =
  | 'amex'
  | 'dankort'
  | 'dinersclub'
  | 'discover'
  | 'elo'
  | 'hipercard'
  | 'jcb'
  | 'laser'
  | 'maestro'
  | 'mastercard'
  | 'mir'
  | 'troy'
  | 'unionpay'
  | 'visaelectron'
  | 'visa'
  | 'unknown';

export interface CardNetwork {
  type: Exclude<NgxCardType, 'unknown'>;
  pattern: RegExp;
  /** Global: groups are its successive matches. Otherwise: its capture groups. */
  format: RegExp;
  length: readonly number[];
  cvcLength: readonly number[];
  luhn: boolean;
}

const defaultFormat = /(\d{1,4})/g;

export const CARD_NETWORKS: readonly CardNetwork[] = [
  { type: 'amex', pattern: /^3[47]/, format: /(\d{1,4})(\d{1,6})?(\d{1,5})?/, length: [15], cvcLength: [4], luhn: true },
  { type: 'dankort', pattern: /^5019/, format: defaultFormat, length: [16], cvcLength: [3], luhn: true },
  {
    type: 'dinersclub',
    pattern: /^(36|38|30[0-5])/,
    format: /(\d{1,4})(\d{1,6})?(\d{1,4})?/,
    length: [14],
    cvcLength: [3],
    luhn: true,
  },
  { type: 'discover', pattern: /^(6011|65|64[4-9]|622)/, format: defaultFormat, length: [16], cvcLength: [3], luhn: true },
  {
    type: 'elo',
    pattern:
      /^401178|^401179|^431274|^438935|^451416|^457393|^457631|^457632|^504175|^627780|^636297|^636369|^636368|^(506699|5067[0-6]\d|50677[0-8])|^(50900\d|5090[1-9]\d|509[1-9]\d{2})|^65003[1-3]|^(65003[5-9]|65004\d|65005[0-1])|^(65040[5-9]|6504[1-3]\d)|^(65048[5-9]|65049\d|6505[0-2]\d|65053[0-8])|^(65054[1-9]|6505[5-8]\d|65059[0-8])|^(65070\d|65071[0-8])|^65072[0-7]|^(65090[1-9]|65091\d|650920)|^(65165[2-9]|6516[6-7]\d)|^(65500\d|65501\d)|^(65502[1-9]|6550[3-4]\d|65505[0-8])|^(65092[1-9]|65097[0-8])/,
    format: defaultFormat,
    length: [16],
    cvcLength: [3],
    luhn: true,
  },
  {
    type: 'hipercard',
    pattern: /^(384100|384140|384160|606282|637095|637568|60(?!11))/,
    format: defaultFormat,
    length: [14, 15, 16, 17, 18, 19],
    cvcLength: [3],
    luhn: true,
  },
  {
    type: 'jcb',
    pattern: /^(308[8-9]|309[0-3]|3094[0]{4}|309[6-9]|310[0-2]|311[2-9]|3120|315[8-9]|333[7-9]|334[0-9]|35)/,
    format: defaultFormat,
    length: [16, 19],
    cvcLength: [3],
    luhn: true,
  },
  { type: 'laser', pattern: /^(6706|6771|6709)/, format: defaultFormat, length: [16, 17, 18, 19], cvcLength: [3], luhn: true },
  {
    type: 'maestro',
    pattern: /^(50|5[6-9]|6007|6220|6304|6703|6708|6759|676[1-3])/,
    format: defaultFormat,
    length: [12, 13, 14, 15, 16, 17, 18, 19],
    cvcLength: [3],
    luhn: true,
  },
  {
    type: 'mastercard',
    pattern: /^(5[1-5]|677189)|^(22[2-9][1-9]|2[3-6]\d{2}|27[0-1]\d|2720)/,
    format: defaultFormat,
    length: [16],
    cvcLength: [3],
    luhn: true,
  },
  { type: 'mir', pattern: /^220[0-4][0-9][0-9]\d{10}$/, format: defaultFormat, length: [16], cvcLength: [3], luhn: true },
  { type: 'troy', pattern: /^9792/, format: defaultFormat, length: [16], cvcLength: [3], luhn: true },
  { type: 'unionpay', pattern: /^62/, format: defaultFormat, length: [16, 17, 18, 19], cvcLength: [3], luhn: false },
  {
    type: 'visaelectron',
    pattern: /^4(026|17500|405|508|844|91[37])/,
    format: defaultFormat,
    length: [16],
    cvcLength: [3],
    luhn: true,
  },
  { type: 'visa', pattern: /^4/, format: defaultFormat, length: [13, 16], cvcLength: [3], luhn: true },
];

/** The network whose pattern gives the longest match on the number's digits. */
export function networkForNumber(num: string): CardNetwork | undefined {
  const digits = num.replace(/\D/g, '');
  let found: { network: CardNetwork; match: string } | undefined;
  for (const network of CARD_NETWORKS) {
    const match = digits.match(network.pattern);
    if (match && (!found || match[0].length > found.match.length)) {
      found = { network, match: match[0] };
    }
  }
  return found?.network;
}

export function networkForType(type: NgxCardType | null | undefined): CardNetwork | undefined {
  return CARD_NETWORKS.find((network) => network.type === type);
}

/** The card type of a number, or null when it is empty or matches no network. */
export function cardTypeOf(num: string): NgxCardType | null {
  if (!num) {
    return null;
  }
  return networkForNumber(num)?.type ?? null;
}
