import type { Bike } from '../../utils/bikeData';

export const MAX_CATALOGUE_QUESTION_LENGTH = 180;

export type CatalogueAnswer = {
  text: string;
  link: { href: string; label: string };
};

const fallback: CatalogueAnswer = {
  text: 'Ask about a listed Yamaha model and a published specification, or send a showroom enquiry.',
  link: { href: '/request', label: 'Open the showroom enquiry form' },
};

const compareAnswer: CatalogueAnswer = {
  text: 'Compare published specifications for up to three Yamaha models.',
  link: { href: '/compare', label: 'Open the comparison tool' },
};

const modelAliases: Record<string, readonly string[]> = {
  'yamaha-r15m': ['r15m', 'r15 m'],
  'yamaha-r15v4': ['r15 v4', 'r15v4'],
  'yamaha-mt15-v2': ['mt 15', 'mt15'],
  'yamaha-xsr155': ['xsr 155', 'xsr155'],
  'yamaha-fzs-fi-v4': ['fz s', 'fzs'],
  'yamaha-fzx': ['fz x', 'fzx'],
  'yamaha-aerox155-s': ['aerox 155', 'aerox155'],
  'yamaha-rayzr-125': ['rayzr', 'ray zr'],
  'yamaha-fascino-125': ['fascino'],
  'yamaha-ec06': ['ec 06', 'ec06'],
  'yamaha-aerox-e': ['aerox e', 'aeroxe'],
};

const training = {
  engine: ['engine', 'engine capacity', 'displacement', 'cubic capacity', 'how many cc', 'motor type'],
  height: ['seat height', 'seat high', 'saddle height', 'low seat', 'height'],
  weight: ['weight', 'kerb weight', 'how heavy', 'weigh', 'mass'],
  transmission: ['gearbox', 'transmission', 'number of gears', 'speed gearbox', 'automatic or manual'],
  economy: ['mileage', 'fuel economy', 'km per litre', 'kilometres per liter', 'electric range', 'range', 'how far on a charge'],
  brakes: ['brakes', 'braking system', 'abs', 'anti lock brakes', 'disc brake'],
  tank: ['fuel tank', 'tank capacity', 'petrol tank size', 'how many litres in the tank'],
  colours: ['colours', 'colors', 'paint choices', 'colour options'],
  comparison: ['compare', 'comparison', 'difference between', 'versus', 'vs', 'side by side'],
  enquiry: ['price', 'cost', 'on road', 'how much', 'in stock', 'availability', 'delivery', 'buy', 'test ride'],
} as const;

type Intent = keyof typeof training;
const stopWords = new Set(['a', 'an', 'and', 'are', 'does', 'for', 'has', 'i', 'is', 'it', 'of', 'on', 'the', 'to', 'what', 'with', 'yamaha']);

function normalize(text: string) {
  return text.normalize('NFKC').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

function features(phrase: string) {
  const words = phrase.split(' ').filter(word => word && !stopWords.has(word));
  return new Set([...words, ...words.slice(1).map((word, index) => words[index] + ' ' + word)]);
}

// One-nearest-neighbour text classifier over labelled examples. Unknown or
// conflicting intent falls back to the model page or showroom enquiry.
const examples = (Object.entries(training) as [Intent, readonly string[]][]).flatMap(
  ([intent, phrases]) => phrases.map(phrase => ({ intent, tokens: features(phrase) })),
);

function classify(phrase: string): Intent | undefined {
  const tokens = features(phrase);
  let best = 0;
  let result: Intent | undefined;
  for (const { intent, tokens: example } of examples) {
    const shared = [...example].filter(token => tokens.has(token)).length;
    const similarity = 2 * shared / (tokens.size + example.size);
    if (similarity > best) {
      best = similarity;
      result = intent;
    } else if (similarity === best && result !== intent) {
      result = undefined;
    }
  }
  return best >= 0.34 ? result : undefined;
}

const specification = {
  engine: (bike: Bike) => 'Engine / motor: ' + bike.engine,
  height: (bike: Bike) => 'Seat height: ' + bike.specs.seatHeight,
  weight: (bike: Bike) => 'Kerb weight: ' + bike.weight,
  transmission: (bike: Bike) => 'Transmission: ' + bike.specs.gearbox,
  economy: (bike: Bike) => (bike.category === 'Electric' ? 'Published range: ' : 'Indicative fuel economy: ') + bike.mileage,
  brakes: (bike: Bike) => 'Brakes: ' + bike.specs.brakes,
  tank: (bike: Bike) => bike.category === 'Electric' ? undefined : 'Fuel tank: ' + bike.fuelTank,
  colours: (bike: Bike) => 'Listed colours: ' + bike.colors.map(colour => colour.name).join(', '),
};

export function answerCatalogueQuestion(question: string, catalogue: readonly Bike[]): CatalogueAnswer {
  if (question.length > MAX_CATALOGUE_QUESTION_LENGTH) return fallback;

  let phrase = ' ' + normalize(question) + ' ';
  const matched = catalogue.filter(bike => {
    const aliases = [normalize(bike.name.replace(/^Yamaha /, '')), ...(modelAliases[bike.id] || [])];
    const alias = aliases.find(candidate => phrase.includes(' ' + candidate + ' '));
    if (!alias) return false;
    phrase = phrase.replaceAll(' ' + alias + ' ', ' ');
    return true;
  });

  const intent = classify(phrase.trim());
  if (intent === 'enquiry') {
    return {
      text: 'Use the showroom enquiry form to check current prices, allocation or test-ride availability.',
      link: fallback.link,
    };
  }
  if (intent === 'comparison' || matched.length > 1) {
    return matched.length === 0 ? compareAnswer : {
      ...compareAnswer,
      link: { ...compareAnswer.link, href: '/compare?bikes=' + matched.slice(0, 3).map(bike => bike.id).join(',') },
    };
  }

  const bike = matched[0];
  if (!bike) return fallback;

  const fact = intent && specification[intent](bike);
  return {
    text: fact ? bike.name + ' · ' + fact : 'View the published specifications for ' + bike.name + '.',
    link: { href: '/bike/' + bike.id, label: 'View ' + bike.name },
  };
}
