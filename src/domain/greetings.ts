import { RELATION_PRESETS, type Relative, type RelationTag } from './types';

export interface GreetingTemplate {
  id: string;
  title: string;
  text: string;
}

function getPreset(tag: RelationTag) {
  return RELATION_PRESETS.find((p) => p.tag === tag) ?? RELATION_PRESETS[RELATION_PRESETS.length - 1]!;
}

export function getGreetingsForRelative(relative: Relative): GreetingTemplate[] {
  const preset = getPreset(relative.relationTag);
  const isF = preset.gender === 'f';
  const name = relative.name.trim();

  if (relative.relationTag === 'mother') {
    return [
      { id: 'm1', title: 'اطمئنان دافئ', text: `السلام عليكم يا أمي، وحشتيني جداً. طمنيني عليكي عاملة إيه النهارده؟` },
      { id: 'm2', title: 'دعوة سريعة', text: `صباح الخير يا ست الكل، حبيت أسمع صوتك وأطمن عليكي. ربنا يبارك في صحتك وعمرك.` },
      { id: 'm3', title: 'رسالة قصيرة', text: `أمي حبيبتي، فاكرك بدعوة حلوة دلوقتي. بتحتاجي أي حاجة؟` }
    ];
  }

  if (relative.relationTag === 'father') {
    return [
      { id: 'f1', title: 'اطمئنان دافئ', text: `السلام عليكم يا بابا، طمني عليك أخبارك إيه النهارده؟` },
      { id: 'f2', title: 'تحية وبرّ', text: `يا رب تكون بخير وصحة يا أبي، حبيت أسلم عليك وأطمن. ربنا يحفظك لينا.` },
      { id: 'f3', title: 'رسالة قصيرة', text: `بابا الغالي، بتمنى يومك يكون هادي وحلو. هكلمك قريب إن شاء الله.` }
    ];
  }

  if (preset.senior) {
    return [
      {
        id: 's1',
        title: 'سؤال لطيف',
        text: isF
          ? `السلام عليكم يا ${name}، يا رب تكوني بألف خير وصحة. حبيت أطمن عليكي.`
          : `السلام عليكم يا ${name}، يا رب تكون بألف خير وصحة. حبيت أطمن عليك.`
      },
      {
        id: 's2',
        title: 'بعد غياب',
        text: isF
          ? `يا ${name} الغالية، عذراً على الانشغال، والله في البال دايماً. طمنيني عليكي وعلى الأولاد.`
          : `يا ${name} الغالي، عذراً على الانشغال، والله في البال دايماً. طمني عليك وعلى البيت.`
      },
      {
        id: 's3',
        title: 'تهنئة ودعاء',
        text: isF
          ? `مساء الخير يا ${name}، ربنا يرزقك الصحة وراحة البال دايماً.`
          : `مساء الخير يا ${name}، ربنا يرزقك الصحة وراحة البال دايماً.`
      }
    ];
  }

  return [
    {
      id: 'p1',
      title: 'تحية خفيفة',
      text: isF
        ? `السلام عليكم يا ${name}، عاملة إيه؟ وحشاني أخبارك والله.`
        : `السلام عليكم يا ${name}، عامل إيه؟ وحشاني أخبارك والله.`
    },
    {
      id: 'p2',
      title: 'اطمئنان سريع',
      text: isF
        ? `أهلاً يا ${name}، افتكرتك دلوقتي فحبيت أطمن عليكي. يا رب تكوني بخير.`
        : `أهلاً يا ${name}، افتكرتك دلوقتي فحبيت أطمن عليك. يا رب تكون بخير.`
    },
    {
      id: 'p3',
      title: 'جمعة مباركة',
      text: isF
        ? `جمعة مباركة يا ${name}، يا رب تكون أيامك كلها خير وسعادة.`
        : `جمعة مباركة يا ${name}، يا رب تكون أيامك كلها خير وسعادة.`
    }
  ];
}
