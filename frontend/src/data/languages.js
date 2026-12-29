export const SUPPORTED_LANGUAGES = [
  {
    id: 'en',
    code: 'EN',
    label: 'English',
    nativeName: 'English',
    locale: 'en-US',
    register: 'Polite & Professional',
    promptPrefix: 'Thank you for joining today. ',
    spokenPrefix: (score, grade) => `Thank you. Score ${score} percent, grade ${grade}.`,
    followUpPrefix: 'Follow-up question:',
    strongFeedback: (missed) =>
      `Thank you—well structured and thorough across core mechanisms, trade-offs, and failure safeguards.${
        missed.length ? ` To polish even further, briefly touch on ${missed.slice(0, 2).join(', ')}.` : ''
      }`,
    midFeedback: (matched, missed) =>
      `Thank you for the response—${
        matched ? `you covered solid points (${matched}). ` : 'you have a workable starting point. '
      }Candidly, to meet a strong-hire bar, please expand on ${missed} and measurable trade-offs.`,
    briefFeedback: (missed) =>
      `Thank you for answering. To be candid, this draft is too brief for a technical interview and omits core mechanisms such as ${missed}. Please explain the step-by-step design and failure handling.`,
    followUpGood: 'Thank you—clear, decisive follow-up defense addressing edge-case constraints.',
    followUpImprove:
      'Thank you for the follow-up. Candidly, tie your rationale more explicitly to latency, failure recovery, or security trade-offs.',
  },
  {
    id: 'ja',
    code: '日本語',
    label: 'Japanese',
    nativeName: '日本語 (敬語)',
    locale: 'ja-JP',
    register: '敬語・丁寧',
    promptPrefix: '本日はよろしくお願いいたします。',
    spokenPrefix: (score, grade) => `評価スコアは${score}パーセント、ランク${grade}です。`,
    followUpPrefix: '続いて、追加のご質問です。',
    strongFeedback: (missed) =>
      `丁寧かつ的確なご回答です。設計意図とトレードオフが明確に整理されています。${
        missed.length ? `さらに完成度を高めるため、${missed.slice(0, 2).join('・')}についても言及いただくと万全です。` : ''
      }`,
    midFeedback: (matched, missed) =>
      `ご回答ありがとうございます。${
        matched ? `${matched}などの要点は適切に押さえられています。` : '基本的な方向性は適切です。'
      }一方で率直に申し上げますと、より高い評価には${missed}や障害時の挙動を具体的に補足いただく必要がございます。`,
    briefFeedback: (missed) =>
      `ご回答ありがとうございます。率直に申し上げて、技術面接の基準に対して説明が短く、${missed}といった重要要素が不足しています。具体的な設計手順まで順を追ってご説明ください。`,
    followUpGood: '的確で論理的な補足ご説明です。エッジケースへの配慮が十分になされています。',
    followUpImprove:
      'ご回答ありがとうございます。率直に申し上げますと、遅延・障害復旧・セキュリティ面の根拠をさらに明確にしていただくと説得力が増します。',
  },
  {
    id: 'hi',
    code: 'हिन्दी',
    label: 'Hindi',
    nativeName: 'हिन्दी (विनम्र)',
    locale: 'hi-IN',
    register: 'विनम्र एवं व्यावसायिक',
    promptPrefix: 'साक्षात्कार में आपका स्वागत है। कृपया बताइए: ',
    spokenPrefix: (score, grade) => `धन्यवाद। आपका स्कोर ${score} प्रतिशत, ग्रेड ${grade} है।`,
    followUpPrefix: 'अगला फॉलो-अप प्रश्न:',
    strongFeedback: (missed) =>
      `बहुत अच्छा और सुव्यवस्थित उत्तर। आपने मुख्य तकनीक, ट्रेड-ऑफ़ और एरर हैंडलिंग को स्पष्ट समझाया है।${
        missed.length ? ` इसे और बेहतर बनाने के लिए कृपया ${missed.slice(0, 2).join(', ')} का भी उल्लेख करें।` : ''
      }`,
    midFeedback: (matched, missed) =>
      `उत्तर के लिए धन्यवाद—${
        matched ? `आपने ${matched} जैसे अच्छे बिंदु कवर किए हैं। ` : 'शुरुआत अच्छी है। '
      }ईमानदारी से कहें तो वरिष्ठ स्तर के मूल्यांकन के लिए कृपया ${missed} और सिस्टम स्केलिंग पर विस्तार से बताएं।`,
    briefFeedback: (missed) =>
      `उत्तर के लिए धन्यवाद। स्पष्ट रूप से कहें तो यह उत्तर तकनीकी साक्षात्कार के लिहाज से बहुत संक्षिप्त है और इसमें ${missed} जैसे मुख्य बिंदु छूट गए हैं। कृपया पूरा आर्किटेक्चर चरणबद्ध समझाएं।`,
    followUpGood: 'सटीक और स्पष्ट फॉलो-अप उत्तर—आपने प्रोडक्शन एज-केस को अच्छी तरह संभाला।',
    followUpImprove:
      'प्रयास के लिए धन्यवाद। कृपया अपने तर्क को लेटेंसी, सुरक्षा या फेलियर रिकवरी से सीधे जोड़ें।',
  },
  {
    id: 'es',
    code: 'ES',
    label: 'Spanish',
    nativeName: 'Español (Formal)',
    locale: 'es-ES',
    register: 'Formal y Profesional',
    promptPrefix: 'Gracias por acompañarnos hoy. Por favor explique: ',
    spokenPrefix: (score, grade) => `Gracias. Puntuación ${score} por ciento, calificación ${grade}.`,
    followUpPrefix: 'Pregunta de seguimiento:',
    strongFeedback: (missed) =>
      `Excelente respuesta, muy bien estructurada en arquitectura, compensaciones y manejo de fallos.${
        missed.length ? ` Para perfeccionarla aún más, mencione brevemente ${missed.slice(0, 2).join(', ')}.` : ''
      }`,
    midFeedback: (matched, missed) =>
      `Gracias por su respuesta—${
        matched ? `cubrió bien ${matched}. ` : 'es una base válida. '
      }Con franqueza, para un nivel sénior hace falta profundizar en ${missed} y en los compromisos de rendimiento.`,
    briefFeedback: (missed) =>
      `Gracias por responder. Siendo honestos, la explicación es demasiado breve para una entrevista técnica y omite conceptos clave como ${missed}.`,
    followUpGood: 'Defensa clara y sólida frente al caso límite planteado.',
    followUpImprove:
      'Gracias por el seguimiento. Conviene vincular su argumento directamente con latencia, resiliencia o seguridad.',
  },
  {
    id: 'fr',
    code: 'FR',
    label: 'French',
    nativeName: 'Français (Formel)',
    locale: 'fr-FR',
    register: 'Poli et Professionnel',
    promptPrefix: 'Merci pour votre temps. Pourriez-vous expliquer : ',
    spokenPrefix: (score, grade) => `Merci. Score de ${score} pour cent, niveau ${grade}.`,
    followUpPrefix: 'Question complémentaire :',
    strongFeedback: (missed) =>
      `Réponse très structurée et rigoureuse sur l'architecture et la gestion des erreurs.${
        missed.length ? ` Pour aller encore plus loin, précisez brièvement ${missed.slice(0, 2).join(', ')}.` : ''
      }`,
    midFeedback: (matched, missed) =>
      `Merci pour votre réponse—${
        matched ? `vous avez bien abordé ${matched}. ` : 'la base est correcte. '
      }Pour être franc, il faudrait détailler davantage ${missed} et les compromis de production.`,
    briefFeedback: (missed) =>
      `Merci d'avoir répondu. Honnêtement, cette réponse est trop succincte et omet des notions essentielles telles que ${missed}.`,
    followUpGood: 'Explication claire et convaincante sur les cas limites.',
    followUpImprove:
      'Merci. Reliez plus explicitement votre choix technique à la latence, la reprise sur erreur ou la sécurité.',
  },
  {
    id: 'de',
    code: 'DE',
    label: 'German',
    nativeName: 'Deutsch (Sie-Form)',
    locale: 'de-DE',
    register: 'Höflich & Professionell',
    promptPrefix: 'Vielen Dank für Ihre Zeit. Bitte erläutern Sie: ',
    spokenPrefix: (score, grade) => `Vielen Dank. Punktzahl ${score} Prozent, Note ${grade}.`,
    followUpPrefix: 'Nachfrage:',
    strongFeedback: (missed) =>
      `Sehr klare und fundierte Antwort zu Architektur, Trade-offs und Ausfallsicherheit.${
        missed.length ? ` Ergänzen Sie bei Gelegenheit noch kurz ${missed.slice(0, 2).join(', ')}.` : ''
      }`,
    midFeedback: (matched, missed) =>
      `Vielen Dank—${
        matched ? `gute Punkte zu ${matched}. ` : 'ein solider Ansatz. '
      }Ehrlich gesagt fehlt für ein Senior-Niveau noch Tiefe bei ${missed} und konkreten Latenz-Abwägungen.`,
    briefFeedback: (missed) =>
      `Danke für Ihre Antwort. Offen gesagt ist diese Ausführung für ein technisches Interview zu knapp und lässt Kernkonzepte wie ${missed} aus.`,
    followUpGood: 'Klare, überzeugende Begründung zu den genannten Randbedingungen.',
    followUpImprove:
      'Danke für die Ergänzung. Bitte verknüpfen Sie Ihre Entscheidung noch direkter mit Latenz, Fehlertoleranz oder Sicherheit.',
  },
  {
    id: 'ko',
    code: '한국어',
    label: 'Korean',
    nativeName: '한국어 (존댓말)',
    locale: 'ko-KR',
    register: '정중하고 전문적인 어조',
    promptPrefix: '참여해 주셔서 감사합니다. 다음 질문에 대해 설명해 주시겠습니까? ',
    spokenPrefix: (score, grade) => `감사합니다. 점수는 ${score}퍼센트, 등급은 ${grade}입니다.`,
    followUpPrefix: '추가 질문입니다:',
    strongFeedback: (missed) =>
      `핵심 원리와 트레이드오프, 장애 대응까지 매우 체계적으로 설명해 주셨습니다.${
        missed.length ? ` ${missed.slice(0, 2).join(', ')} 부분만 보완하시면 더욱 완벽합니다.` : ''
      }`,
    midFeedback: (matched, missed) =>
      `답변 감사합니다. ${
        matched ? `${matched} 등 핵심 요소는 잘 짚어주셨습니다. ` : '기본 방향은 적절합니다. '
      }솔직히 말씀드리면, 시니어 기준에 도달하려면 ${missed} 및 성능/장애 트레이드오프를 더 구체화할 필요가 있습니다.`,
    briefFeedback: (missed) =>
      `답변 감사합니다. 솔직하게 평가하자면 실무 기술 면접 기준에는 설명이 다소 짧아 ${missed} 같은 핵심 개념이 누락되었습니다.`,
    followUpGood: '예외 상황과 제약 조건을 정확히 짚어낸 훌륭한 추가 답변입니다.',
    followUpImprove:
      '감사합니다. 지연 시간, 복구 전략 또는 보안 측면의 근거를 더 명확히 연결해 주시면 좋겠습니다.',
  },
  {
    id: 'zh',
    code: '中文',
    label: 'Mandarin',
    nativeName: '中文 (礼貌专业)',
    locale: 'zh-CN',
    register: '礼貌且专业',
    promptPrefix: '感谢您参加面试。请您说明：',
    spokenPrefix: (score, grade) => `谢谢您。本次评估得分为${score}分，等级${grade}。`,
    followUpPrefix: '追问问题：',
    strongFeedback: (missed) =>
      `回答条理清晰，对核心机制、架构权衡与容错保护阐述充分。${
        missed.length ? `如能补充说明${missed.slice(0, 2).join('、')}会更完善。` : ''
      }`,
    midFeedback: (matched, missed) =>
      `感谢您的回答—${
        matched ? `您准确涵盖了${matched}等要点。` : '基础思路正确。'
      }坦率地说，若要达到资深工程师标准，还需深入说明${missed}及生产环境权衡。`,
    briefFeedback: (missed) =>
      `感谢作答。坦诚而言，当前回答在技术深度上偏简略，缺少${missed}等关键机制，请逐步展开架构与异常处理细节。`,
    followUpGood: '追问防守清晰果断，充分考虑了边界与可靠性条件。',
    followUpImprove:
      '感谢补充。建议将理由更直接地结合延迟、故障恢复或安全性权衡来说明。',
  },
];

export function getLanguageMeta(langId) {
  return SUPPORTED_LANGUAGES.find((l) => l.id === langId) || SUPPORTED_LANGUAGES[0];
}
