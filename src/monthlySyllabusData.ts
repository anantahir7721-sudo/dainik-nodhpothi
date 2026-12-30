// Official GSEB Gujarat Secondary Education Board Academic Calendar 2026-27
// Monthly Syllabus Distribution (માસવાર આયોજન) for Standard 9 and 10 (ગણિત & વિજ્ઞાન)

export interface MonthlySyllabusEntry {
  monthId: string;           // e.g. "2026-06"
  monthNameGuj: string;      // "જૂન, ૨૦૨૬"
  monthNameShort: string;    // "જૂન"
  year: number;              // 2026 or 2027
  monthNum: number;          // 1 to 12
  startDate: string;         // "2026-06-08"
  endDate: string;           // "2026-06-30"
  workingDays: number;       // e.g. 19
  examNote?: string;         // e.g. "પ્રથમ પરીક્ષા: ૨૨ ઓક્ટોબર, ૨૦૨૬ થી"
  std9: {
    maths: {
      chapterNumbers: number[];
      chapterNames: string[];
      description: string;
    };
    science: {
      chapterNumbers: number[];
      chapterNames: string[];
      description: string;
    };
  };
  std10: {
    maths: {
      chapterNumbers: number[];
      chapterNames: string[];
      description: string;
    };
    science: {
      chapterNumbers: number[];
      chapterNames: string[];
      description: string;
    };
  };
}

export interface GazettedHoliday {
  date: string;              // "YYYY-MM-DD"
  name: string;              // "સ્વાતંત્ર્ય દિન", "જન્માષ્ટમી", etc.
  type: "gazetted" | "vacation" | "festival";
}

// Complete 2026-27 Monthly Syllabus Distribution as per official GSEB circular
export const MONTHLY_SYLLABUS_2026_27: MonthlySyllabusEntry[] = [
  {
    monthId: "2026-06",
    monthNameGuj: "જૂન, ૨૦૨૬",
    monthNameShort: "જૂન",
    year: 2026,
    monthNum: 6,
    startDate: "2026-06-08",
    endDate: "2026-06-30",
    workingDays: 19,
    std9: {
      maths: {
        chapterNumbers: [1, 5],
        chapterNames: ["1. સંખ્યા પદ્ધતિ", "5. યુક્લિડની ભૂમિતિનો પરિચય"],
        description: "પ્રકરણ ૧ અને પ્રકરણ ૫"
      },
      science: {
        chapterNumbers: [1],
        chapterNames: ["પ્રકરણ 1: આપણી આસપાસમાં દ્રવ્ય"],
        description: "પ્રકરણ ૧: આપણી આસપાસમાં દ્રવ્ય"
      }
    },
    std10: {
      maths: {
        chapterNumbers: [1, 14],
        chapterNames: ["1. વાસ્તવિક સંખ્યાઓ", "14. સંભાવના"],
        description: "પ્રકરણ ૧ (વાસ્તવિક સંખ્યાઓ) અને પ્રકરણ ૧૪ (સંભાવના)"
      },
      science: {
        chapterNumbers: [1, 13],
        chapterNames: ["1. રાસાયણિક પ્રક્રિયાઓ અને સમીકરણો", "13. આપણું પર્યાવરણ"],
        description: "પ્રકરણ ૧ (રાસાયણિક પ્રક્રિયાઓ) અને પ્રકરણ ૧૩ (આપણું પર્યાવરણ)"
      }
    }
  },
  {
    monthId: "2026-07",
    monthNameGuj: "જુલાઈ, ૨૦૨૬",
    monthNameShort: "જુલાઈ",
    year: 2026,
    monthNum: 7,
    startDate: "2026-07-01",
    endDate: "2026-07-31",
    workingDays: 27,
    std9: {
      maths: {
        chapterNumbers: [2, 3],
        chapterNames: ["2. બહુપદીઓ", "3. યામ ભૂમિતિ"],
        description: "પ્રકરણ ૨ (બહુપદીઓ) અને પ્રકરણ ૩ (યામ ભૂમિતિ)"
      },
      science: {
        chapterNumbers: [2, 5],
        chapterNames: ["પ્રકરણ 2: આપણી આસપાસના દ્રવ્યો શુદ્ધ છે?", "પ્રકરણ 5: સજીવનો પાયાનો એકમ"],
        description: "પ્રકરણ ૨ અને પ્રકરણ ૫ (સજીવનો પાયાનો એકમ)"
      }
    },
    std10: {
      maths: {
        chapterNumbers: [2, 13],
        chapterNames: ["2. બહુપદીઓ", "13. આંકડાશાસ્ત્ર"],
        description: "પ્રકરણ ૨ (બહુપદીઓ) અને પ્રકરણ ૧૩ (આંકડાશાસ્ત્ર)"
      },
      science: {
        chapterNumbers: [5, 9],
        chapterNames: ["5. જૈવિક ક્રિયાઓ", "9. પ્રકાશ - પરાવર્તન અને વક્રીભવન"],
        description: "પ્રકરણ ૫ (જૈવિક ક્રિયાઓ) અને પ્રકરણ ૯ (પ્રકાશ - પરાવર્તન અને વક્રીભવન)"
      }
    }
  },
  {
    monthId: "2026-08",
    monthNameGuj: "ઓગસ્ટ, ૨૦૨૬",
    monthNameShort: "ઓગસ્ટ",
    year: 2026,
    monthNum: 8,
    startDate: "2026-08-01",
    endDate: "2026-08-31",
    workingDays: 23,
    std9: {
      maths: {
        chapterNumbers: [4],
        chapterNames: ["4. દ્વિચલ સુરેખ સમીકરણો"],
        description: "પ્રકરણ ૪: દ્વિચલ સુરેખ સમીકરણો"
      },
      science: {
        chapterNumbers: [12, 7],
        chapterNames: ["પ્રકરણ 12: અન્નસ્ત્રોતોમાં સુધારણા", "પ્રકરણ 7: ગતિ"],
        description: "પ્રકરણ ૧૨ અને પ્રકરણ ૭ (ગતિ)"
      }
    },
    std10: {
      maths: {
        chapterNumbers: [3, 7],
        chapterNames: ["3. દ્વિચલ સુરેખ સમીકરણયુગ્મ", "7. યામ ભૂમિતિ"],
        description: "પ્રકરણ ૩ (દ્વિચલ સુરેખ સમીકરણયુગ્મ) અને પ્રકરણ ૭ (યામ ભૂમિતિ)"
      },
      science: {
        chapterNumbers: [2, 10],
        chapterNames: ["2. એસિડ, બેઇઝ અને ક્ષાર", "10. માનવ આંખ અને રંગબેરંગી દુનિયા"],
        description: "પ્રકરણ ૨ (એસિડ, બેઇઝ અને ક્ષાર) અને પ્રકરણ ૧૦ (માનવ આંખ)"
      }
    }
  },
  {
    monthId: "2026-09",
    monthNameGuj: "સપ્ટેમ્બર, ૨૦૨૬",
    monthNameShort: "સપ્ટેમ્બર",
    year: 2026,
    monthNum: 9,
    startDate: "2026-09-01",
    endDate: "2026-09-30",
    workingDays: 24,
    std9: {
      maths: {
        chapterNumbers: [6],
        chapterNames: ["6. રેખાઓ અને ખૂણાઓ"],
        description: "પ્રકરણ ૬: રેખાઓ અને ખૂણાઓ"
      },
      science: {
        chapterNumbers: [8],
        chapterNames: ["પ્રકરણ 8: બળ તથા ગતિના નિયમો"],
        description: "પ્રકરણ ૮: બળ તથા ગતિના નિયમો"
      }
    },
    std10: {
      maths: {
        chapterNumbers: [5, 6],
        chapterNames: ["5. સમાંતર શ્રેણી", "6. ત્રિકોણ"],
        description: "પ્રકરણ ૫ (સમાંતર શ્રેણી) અને પ્રકરણ ૬ (ત્રિકોણ)"
      },
      science: {
        chapterNumbers: [3, 6],
        chapterNames: ["3. ધાતુઓ અને અધાતુઓ", "6. નિયંત્રણ અને સંકલન"],
        description: "પ્રકરણ ૩ (ધાતુઓ અને અધાતુઓ) અને પ્રકરણ ૬ (નિયંત્રણ અને સંકલન)"
      }
    }
  },
  {
    monthId: "2026-10",
    monthNameGuj: "ઓક્ટોબર, ૨૦૨૬",
    monthNameShort: "ઓક્ટોબર",
    year: 2026,
    monthNum: 10,
    startDate: "2026-10-01",
    endDate: "2026-10-31",
    workingDays: 24,
    examNote: "પ્રથમ પરીક્ષા: ૨૨ ઓક્ટોબર, ૨૦૨૬ થી (જૂન થી સપ્ટેમ્બર સુધીનો અભ્યાસક્રમ)",
    std9: {
      maths: {
        chapterNumbers: [7, 8],
        chapterNames: ["7. ત્રિકોણ", "8. ચતુષ્કોણ (અપૂર્ણ)"],
        description: "પ્રકરણ ૭ (ત્રિકોણ) અને પ્રકરણ ૮ (ચતુષ્કોણ - અપૂર્ણ)"
      },
      science: {
        chapterNumbers: [9, 3],
        chapterNames: ["પ્રકરણ 9: ગુરુત્વાકર્ષણ", "પ્રકરણ 3: પરમાણુઓ અને અણુઓ (અપૂર્ણ)"],
        description: "પ્રકરણ ૯ (ગુરુત્વાકર્ષણ) અને પ્રકરણ ૩ (પરમાણુઓ અને અણુઓ - અપૂર્ણ)"
      }
    },
    std10: {
      maths: {
        chapterNumbers: [10, 11],
        chapterNames: ["10. વર્તુળ", "11. વર્તુળ સંબંધિત ક્ષેત્રફળ"],
        description: "પ્રકરણ ૧૦ (વર્તુળ) અને પ્રકરણ ૧૧ (વર્તુળ સંબંધિત ક્ષેત્રફળ)"
      },
      science: {
        chapterNumbers: [7, 8],
        chapterNames: ["7. સજીવો કેવી રીતે પ્રજનન કરે છે?", "8. આનુવંશિકતા"],
        description: "પ્રકરણ ૭ (પ્રજનન) અને પ્રકરણ ૮ (આનુવંશિકતા)"
      }
    }
  },
  {
    monthId: "2026-11",
    monthNameGuj: "નવેમ્બર, ૨૦૨૬",
    monthNameShort: "નવેમ્બર",
    year: 2026,
    monthNum: 11,
    startDate: "2026-11-01",
    endDate: "2026-11-30",
    workingDays: 7,
    examNote: "દિવાળી વેકેશન (નવેમ્બર માસમાં ૨૧ દિવસ રજાઓ)",
    std9: {
      maths: {
        chapterNumbers: [8],
        chapterNames: ["8. ચતુષ્કોણ (પૂર્ણ)"],
        description: "પ્રકરણ ૮: ચતુષ્કોણ (પૂર્ણ)"
      },
      science: {
        chapterNumbers: [3],
        chapterNames: ["પ્રકરણ 3: પરમાણુઓ અને અણુઓ (પૂર્ણ)"],
        description: "પ્રકરણ ૩: પરમાણુઓ અને અણુઓ (પૂર્ણ)"
      }
    },
    std10: {
      maths: {
        chapterNumbers: [4],
        chapterNames: ["4. દ્વિઘાત સમીકરણ (અપૂર્ણ)"],
        description: "પ્રકરણ ૪: દ્વિઘાત સમીકરણ (અપૂર્ણ)"
      },
      science: {
        chapterNumbers: [11],
        chapterNames: ["11. વિદ્યુત (અપૂર્ણ)"],
        description: "પ્રકરણ ૧૧: વિદ્યુત (અપૂર્ણ)"
      }
    }
  },
  {
    monthId: "2026-12",
    monthNameGuj: "ડિસેમ્બર, ૨૦૨૬",
    monthNameShort: "ડિસેમ્બર",
    year: 2026,
    monthNum: 12,
    startDate: "2026-12-01",
    endDate: "2026-12-31",
    workingDays: 26,
    std9: {
      maths: {
        chapterNumbers: [9, 10],
        chapterNames: ["9. વર્તુળ", "10. હેરોનનું સૂત્ર"],
        description: "પ્રકરણ ૯ (વર્તુળ) અને પ્રકરણ ૧૦ (હેરોનનું સૂત્ર)"
      },
      science: {
        chapterNumbers: [4, 6],
        chapterNames: ["પ્રકરણ 4: પરમાણુનું બંધારણ", "પ્રકરણ 6: પેશીઓ"],
        description: "પ્રકરણ ૪ (પરમાણુનું બંધારણ) અને પ્રકરણ ૬ (પેશીઓ)"
      }
    },
    std10: {
      maths: {
        chapterNumbers: [4, 8, 9],
        chapterNames: ["4. દ્વિઘાત સમીકરણ (પૂર્ણ)", "8. ત્રિકોણમિતિનો પરિચય", "9. ત્રિકોણમિતિના ઉપયોગો"],
        description: "પ્રકરણ ૪ (પૂર્ણ), પ્રકરણ ૮ (ત્રિકોણમિતિનો પરિચય) અને પ્રકરણ ૯ (ત્રિકોણમિતિના ઉપયોગો)"
      },
      science: {
        chapterNumbers: [11, 4],
        chapterNames: ["11. વિદ્યુત (પૂર્ણ)", "4. કાર્બન અને તેના સંયોજનો"],
        description: "પ્રકરણ ૧૧ (વિદ્યુત - પૂર્ણ) અને પ્રકરણ ૪ (કાર્બન અને તેના સંયોજનો)"
      }
    }
  },
  {
    monthId: "2027-01",
    monthNameGuj: "જાન્યુઆરી, ૨૦૨૭",
    monthNameShort: "જાન્યુઆરી",
    year: 2027,
    monthNum: 1,
    startDate: "2027-01-01",
    endDate: "2027-01-31",
    workingDays: 24,
    examNote: "દ્વિતીય પરીક્ષા (ધો. 9) / પ્રિલિમિનરી પરીક્ષા (ધો. 10): ૧૮ જાન્યુઆરી, ૨૦૨૭ થી",
    std9: {
      maths: {
        chapterNumbers: [11],
        chapterNames: ["11. પૃષ્ઠફળ અને ઘનફળ (અપૂર્ણ)"],
        description: "પ્રકરણ ૧૧: પૃષ્ઠફળ અને ઘનફળ (અપૂર્ણ)"
      },
      science: {
        chapterNumbers: [10],
        chapterNames: ["પ્રકરણ 10: કાર્ય અને ઊર્જા (અપૂર્ણ)"],
        description: "પ્રકરણ ૧૦: કાર્ય અને ઊર્જા (અપૂર્ણ)"
      }
    },
    std10: {
      maths: {
        chapterNumbers: [12],
        chapterNames: ["12. પૃષ્ઠફળ અને ઘનફળ"],
        description: "પ્રકરણ ૧૨: પૃષ્ઠફળ અને ઘનફળ (સમગ્ર અભ્યાસક્રમ પૂર્ણ)"
      },
      science: {
        chapterNumbers: [12],
        chapterNames: ["12. વિદ્યુતપ્રવાહની ચુંબકીય અસરો"],
        description: "પ્રકરણ ૧૨: વિદ્યુતપ્રવાહની ચુંબકીય અસરો (સમગ્ર અભ્યાસક્રમ પૂર્ણ)"
      }
    }
  },
  {
    monthId: "2027-02",
    monthNameGuj: "ફેબ્રુઆરી, ૨૦૨૭",
    monthNameShort: "ફેબ્રુઆરી",
    year: 2027,
    monthNum: 2,
    startDate: "2027-02-01",
    endDate: "2027-02-28",
    workingDays: 24,
    examNote: "ધોરણ ૧૦: પુનરાવર્તન અને બોર્ડ પરીક્ષાલક્ષી માર્ગદર્શન",
    std9: {
      maths: {
        chapterNumbers: [11],
        chapterNames: ["11. પૃષ્ઠફળ અને ઘનફળ (પૂર્ણ)"],
        description: "પ્રકરણ ૧૧: પૃષ્ઠફળ અને ઘનફળ (પૂર્ણ)"
      },
      science: {
        chapterNumbers: [10, 11],
        chapterNames: ["પ્રકરણ 10: કાર્ય અને ઊર્જા (પૂર્ણ)", "પ્રકરણ 11: ધ્વનિ (અપૂર્ણ)"],
        description: "પ્રકરણ ૧૦ (પૂર્ણ) અને પ્રકરણ ૧૧ (ધ્વનિ - અપૂર્ણ)"
      }
    },
    std10: {
      maths: {
        chapterNumbers: [],
        chapterNames: ["પુનરાવર્તન અને બોર્ડ પરીક્ષાલક્ષી માર્ગદર્શન"],
        description: "તમામ પ્રકરણોનું પુનરાવર્તન, પ્રશ્નપત્ર સોલ્યુશન અને બોર્ડ તૈયારી"
      },
      science: {
        chapterNumbers: [],
        chapterNames: ["પુનરાવર્તન અને બોર્ડ પરીક્ષાલક્ષી માર્ગદર્શન"],
        description: "તમામ પ્રકરણોનું પુનરાવર્તન, આકૃતિઓ, પ્રયોગો અને બોર્ડ તૈયારી"
      }
    }
  },
  {
    monthId: "2027-03",
    monthNameGuj: "માર્ચ, ૨૦૨૭",
    monthNameShort: "માર્ચ",
    year: 2027,
    monthNum: 3,
    startDate: "2027-03-01",
    endDate: "2027-03-31",
    workingDays: 23,
    examNote: "ધોરણ ૧૦ બોર્ડ પરીક્ષાઓ / ધોરણ ૯ અભ્યાસક્રમ પૂર્ણાહુતિ",
    std9: {
      maths: {
        chapterNumbers: [12],
        chapterNames: ["12. આંકડાશાસ્ત્ર"],
        description: "પ્રકરણ ૧૨: આંકડાશાસ્ત્ર"
      },
      science: {
        chapterNumbers: [11],
        chapterNames: ["પ્રકરણ 11: ધ્વનિ (પૂર્ણ)"],
        description: "પ્રકરણ ૧૧: ધ્વનિ (પૂર્ણ)"
      }
    },
    std10: {
      maths: {
        chapterNumbers: [],
        chapterNames: ["બોર્ડ પરીક્ષા અને વાર્ષિક મૂલ્યાંકન"],
        description: "બોર્ડ પરીક્ષા અને વાર્ષિક મૂલ્યાંકન"
      },
      science: {
        chapterNumbers: [],
        chapterNames: ["બોર્ડ પરીક્ષા અને વાર્ષિક મૂલ્યાંકન"],
        description: "બોર્ડ પરીક્ષા અને વાર્ષિક મૂલ્યાંકન"
      }
    }
  },
  {
    monthId: "2027-04",
    monthNameGuj: "એપ્રિલ, ૨૦૨૭",
    monthNameShort: "એપ્રિલ",
    year: 2027,
    monthNum: 4,
    startDate: "2027-04-01",
    endDate: "2027-04-30",
    workingDays: 22,
    examNote: "વાર્ષિક પરીક્ષા (ધોરણ ૯): ૫ એપ્રિલ, ૨૦૨૭ થી",
    std9: {
      maths: {
        chapterNumbers: [],
        chapterNames: ["વાર્ષિક પરીક્ષા અને પુનરાવર્તન"],
        description: "વાર્ષિક પરીક્ષા અને મૂલ્યાંકન"
      },
      science: {
        chapterNumbers: [],
        chapterNames: ["વાર્ષિક પરીક્ષા અને પુનરાવર્તન"],
        description: "વાર્ષિક પરીક્ષા અને મૂલ્યાંકન"
      }
    },
    std10: {
      maths: {
        chapterNumbers: [],
        chapterNames: ["સત્ર પૂર્ણાહુતિ / પરિણામ તૈયારી"],
        description: "સત્ર પૂર્ણાહુતિ અને પરિણામ તૈયારી"
      },
      science: {
        chapterNumbers: [],
        chapterNames: ["સત્ર પૂર્ણાહુતિ / પરિણામ તૈયારી"],
        description: "સત્ર પૂર્ણાહુતિ અને પરિણામ તૈયારી"
      }
    }
  }
];

// Pre-defined Gazetted / Standard Gujarat School Academic Holidays for 2026-27
export const DEFAULT_GAZETTED_HOLIDAYS_2026_27: GazettedHoliday[] = [
  { date: "2026-06-17", name: "બકરી ઈદ (ઈદ-ઉલ-અઝહા)", type: "festival" },
  { date: "2026-07-07", name: "મોહરમ (તાજિયા)", type: "festival" },
  { date: "2026-07-16", name: "અષાઢી બીજ / રથયાત્રા", type: "festival" },
  { date: "2026-08-15", name: "સ્વાતંત્ર્ય દિન", type: "gazetted" },
  { date: "2026-08-19", name: "પારસી નૂતન વર્ષ (પતેતી)", type: "festival" },
  { date: "2026-08-28", name: "રક્ષાબંધન", type: "festival" },
  { date: "2026-09-04", name: "જન્માષ્ટમી", type: "festival" },
  { date: "2026-09-05", name: "જન્માષ્ટમી (બીજો દિવસ)", type: "festival" },
  { date: "2026-09-16", name: "ઈદ-એ-મિલાદ", type: "festival" },
  { date: "2026-10-02", name: "મહાત્મા ગાંધી જન્મજયંતી", type: "gazetted" },
  { date: "2026-10-20", name: "દશેરા (વિજયાદશમી)", type: "festival" },
  { date: "2026-10-31", name: "સરદાર વલ્લભભાઈ પટેલ જયંતી", type: "gazetted" },
  
  // Diwali Vacation (Approx 21 days in November)
  { date: "2026-11-08", name: "દિવાળી વેકેશન (ધનતેરસ)", type: "vacation" },
  { date: "2026-11-09", name: "દિવાળી વેકેશન (કાળી ચૌદશ)", type: "vacation" },
  { date: "2026-11-10", name: "દિવાળી વેકેશન (દિવાળી)", type: "vacation" },
  { date: "2026-11-11", name: "દિવાળી વેકેશન (નૂતન વર્ષ)", type: "vacation" },
  { date: "2026-11-12", name: "દિવાળી વેકેશન (ભાઈબીજ)", type: "vacation" },
  { date: "2026-11-13", name: "દિવાળી વેકેશન", type: "vacation" },
  { date: "2026-11-14", name: "દિવાળી વેકેશન", type: "vacation" },
  { date: "2026-11-15", name: "દિવાળી વેકેશન", type: "vacation" },
  { date: "2026-11-16", name: "દિવાળી વેકેશન", type: "vacation" },
  { date: "2026-11-17", name: "દિવાળી વેકેશન", type: "vacation" },
  { date: "2026-11-18", name: "દિવાળી વેકેશન", type: "vacation" },
  { date: "2026-11-19", name: "દિવાળી વેકેશન", type: "vacation" },
  { date: "2026-11-20", name: "દિવાળી વેકેશન", type: "vacation" },
  { date: "2026-11-21", name: "દિવાળી વેકેશન", type: "vacation" },
  { date: "2026-11-22", name: "દિવાળી વેકેશન", type: "vacation" },
  { date: "2026-11-23", name: "દિવાળી વેકેશન", type: "vacation" },
  { date: "2026-11-24", name: "દિવાળી વેકેશન", type: "vacation" },
  { date: "2026-11-25", name: "દિવાળી વેકેશન", type: "vacation" },
  { date: "2026-11-26", name: "દિવાળી વેકેશન", type: "vacation" },
  { date: "2026-11-27", name: "દિવાળી વેકેશન", type: "vacation" },
  { date: "2026-11-28", name: "દિવાળી વેકેશન", type: "vacation" },
  
  { date: "2026-12-25", name: "નાતાલ (ખ્રિસ્ત જયંતી)", type: "festival" },
  
  { date: "2027-01-14", name: "ઉત્તરાયણ (મકરસંક્રાંતિ)", type: "festival" },
  { date: "2027-01-15", name: "વાસી ઉત્તરાયણ", type: "festival" },
  { date: "2027-01-26", name: "પ્રજાસત્તાક દિન", type: "gazetted" },
  
  { date: "2027-02-15", name: "મહાશિવરાત્રી", type: "festival" },
  
  { date: "2027-03-08", name: "ધૂળેટી (હોળી)", type: "festival" },
  { date: "2027-03-24", name: "ચેટીચાંદ", type: "festival" },
  { date: "2027-03-26", name: "રમઝાન ઈદ (ઈદ-ઉલ-ફિત્ર)", type: "festival" },
  
  { date: "2027-04-01", name: "શ્રી રામનવમી", type: "festival" },
  { date: "2027-04-08", name: "મહાવીર જયંતી", type: "festival" },
  { date: "2027-04-14", name: "ડૉ. બાબાસાહેબ આંબેડકર જન્મજયંતી", type: "gazetted" }
];

export interface TeacherLeaveRecord {
  date: string;
  leaveType: "CL" | "Medical" | "Duty" | "Training" | "Special" | "Other";
  reason?: string;
}

export const LEAVE_TYPE_LABELS: Record<string, string> = {
  Training: "તાલીમ (Training)",
  CL: "C.L. (કેઝ્યુઅલ રજા)",
  Medical: "મેડિકલ રજા",
  Duty: "ઓન ડ્યુટી રજા (O.D.)",
  Special: "વિશેષ રજા",
  Other: "અન્ય રજા"
};

// Government Secondary School - Lakhapar Standard 9 & 10 Maths/Science Master Timetable
export const GSS_LAKHAPAR_TIMETABLE_PRESET: any = {
  "સોમવાર": [
    { type: "subject", value: "ગણિત", standard: "10" },
    { type: "subject", value: "વિજ્ઞાન", standard: "10" },
    { type: "subject", value: "ગણિત", standard: "9" },
    { type: "subject", value: "વિજ્ઞાન", standard: "9" },
    { type: "office", value: "વહીવટી કાર્ય", standard: "" },
    { type: "other", value: "વિજ્ઞાન લેબ / મૂલ્યાંકન", standard: "" },
    { type: "subject", value: "ગણિત", standard: "9" },
    { type: "other", value: "સહ-અભ્યાસિક પ્રવૃત્તિ / P.T.", standard: "" }
  ],
  "મંગળવાર": [
    { type: "subject", value: "ગણિત", standard: "10" },
    { type: "subject", value: "વિજ્ઞાન", standard: "10" },
    { type: "subject", value: "ગણિત", standard: "9" },
    { type: "subject", value: "વિજ્ઞાન", standard: "9" },
    { type: "office", value: "વહીવટી કાર્ય", standard: "" },
    { type: "other", value: "વિજ્ઞાન પ્રયોગ નિદર્શન", standard: "" },
    { type: "subject", value: "ગણિત", standard: "10" },
    { type: "other", value: "સહ-અભ્યાસિક પ્રવૃત્તિ", standard: "" }
  ],
  "બુધવાર": [
    { type: "subject", value: "ગણિત", standard: "10" },
    { type: "subject", value: "વિજ્ઞાન", standard: "10" },
    { type: "subject", value: "ગણિત", standard: "9" },
    { type: "subject", value: "વિજ્ઞાન", standard: "9" },
    { type: "office", value: "વહીવટી કાર્ય", standard: "" },
    { type: "other", value: "ઉપચારાત્મક કાર્ય", standard: "" },
    { type: "subject", value: "ગણિત", standard: "10" },
    { type: "other", value: "શારીરિક શિક્ષણ / રમત-ગમત", standard: "" }
  ],
  "ગુરુવાર": [
    { type: "subject", value: "ગણિત", standard: "10" },
    { type: "subject", value: "વિજ્ઞાન", standard: "10" },
    { type: "subject", value: "ગણિત", standard: "9" },
    { type: "subject", value: "વિજ્ઞાન", standard: "9" },
    { type: "office", value: "વહીવટી કાર્ય", standard: "" },
    { type: "other", value: "કમ્પ્યુટર / સ્માર્ટ ક્લાસ", standard: "" },
    { type: "subject", value: "વિજ્ઞાન", standard: "10" },
    { type: "other", value: "વ્યાવસાયિક માર્ગદર્શન (V.G)", standard: "" }
  ],
  "શુક્રવાર": [
    { type: "subject", value: "ગણિત", standard: "10" },
    { type: "subject", value: "વિજ્ઞાન", standard: "10" },
    { type: "subject", value: "ગણિત", standard: "9" },
    { type: "subject", value: "વિજ્ઞાન", standard: "9" },
    { type: "office", value: "વહીવટી કાર્ય", standard: "" },
    { type: "other", value: "એકમ કસોટી મૂલ્યાંકન", standard: "" },
    { type: "other", value: "શારીરિક શિક્ષણ (P.T.)", standard: "" },
    { type: "other", value: "વ્યાવસાયિક માર્ગદર્શન (V.G)", standard: "" }
  ],
  "શનિવાર": [
    { type: "other", value: "પ્રાર્થના / બાલસભા", standard: "" },
    { type: "subject", value: "વિજ્ઞાન", standard: "10" },
    { type: "subject", value: "ગણિત", standard: "9" },
    { type: "subject", value: "વિજ્ઞાન", standard: "9" },
    { type: "office", value: "વહીવટી નોંધણી", standard: "" },
    { type: "other", value: "વાંચન / લાયબ્રેરી તાસ", standard: "" },
    { type: "other", value: "સાપ્તાહિક સમીક્ષા મીટિંગ", standard: "" },
    { type: "other", value: "શાળા આયોજન કાર્ય", standard: "" }
  ]
};
