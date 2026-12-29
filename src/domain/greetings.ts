import {
  DEFAULT_MESSAGE_TEMPLATES,
  RELATION_PRESETS,
  type MessageTemplate,
  type Relative,
  type RelationTag
} from './types';

export interface GreetingTemplate {
  id: string;
  title: string;
  text: string;
}

function getPreset(tag: RelationTag) {
  return RELATION_PRESETS.find((p) => p.tag === tag) ?? RELATION_PRESETS[RELATION_PRESETS.length - 1]!;
}

export function resolveTemplateText(templateText: string, relativeName: string): string {
  const safeName = relativeName.trim() || 'حبيبي';
  return templateText.replace(/\{الاسم\}|\{name\}/g, safeName);
}

export function getGreetingsForRelative(
  relative: Relative,
  customTemplates?: readonly MessageTemplate[]
): GreetingTemplate[] {
  const source = customTemplates && customTemplates.length > 0 ? customTemplates : DEFAULT_MESSAGE_TEMPLATES;
  const name = relative.name.trim();

  if (customTemplates && customTemplates.length > 0) {
    return source.map((t) => ({
      id: t.id,
      title: t.title,
      text: resolveTemplateText(t.text, name)
    }));
  }

  const preset = getPreset(relative.relationTag);
  const isF = preset.gender === 'f';

  if (relative.relationTag === 'mother') {
    return [
      { id: 'm1', title: 'برّ الوالدين', text: `السلام عليكم يا أمي، وحشتيني جداً. طمنيني عليكي عاملة إيه النهارده؟` },
      { id: 'm2', title: 'تواصل واطمئنان', text: `صباح الخير يا ست الكل، حبيت أسمع صوتك وأطمن عليكي. ربنا يبارك في صحتك وعمرك.` },
      { id: 'm3', title: 'صلة رحم', text: `أمي حبيبتي، فاكرك بدعوة حلوة دلوقتي. بتحتاجي أي حاجة؟` }
    ];
  }

  if (relative.relationTag === 'father') {
    return [
      { id: 'f1', title: 'برّ الوالدين', text: `السلام عليكم يا بابا، طمني عليك أخبارك إيه النهارده؟` },
      { id: 'f2', title: 'تواصل واطمئنان', text: `يا رب تكون بخير وصحة يا أبي، حبيت أسلم عليك وأطمن. ربنا يحفظك لينا.` },
      { id: 'f3', title: 'صلة رحم', text: `بابا الغالي، بتمنى يومك يكون هادي وحلو. هكلمك قريب إن شاء الله.` }
    ];
  }

  return source.map((t) => {
    let text = resolveTemplateText(t.text, name);
    if (isF) {
      text = text
        .replace('تكون بألف', 'تكوني بألف')
        .replace('عليك وأسلم', 'عليكي وأسلم')
        .replace('طمني عليك', 'طمنيني عليكي')
        .replace('يشفيك ويعافيك', 'يشفيكي ويعافيكي')
        .replace('يرزقك الخير', 'يرزقك الخير');
    }
    return {
      id: t.id,
      title: t.title,
      text
    };
  });
}
