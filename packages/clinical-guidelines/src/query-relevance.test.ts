import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { isOnTopic } from "./query-relevance";

describe("clinical question relevance", () => {
  const menopause = "Кровотечение в менопаузе";
  const early = "Кровотечение во время беременности в малом сроке";
  const cin = "Рак шейки матки: от NILM до CIN 3 — тактика?";
  const figo = "Классификация миоматозных узлов по FIGO";
  const orads = "Тактика при определении образовании в малом тазу O-RADS 5";

  it("keeps the menopause guideline and drops nosebleed and postpartum hemorrhage", () => {
    assert.equal(isOnTopic(menopause, "Менопауза и климактерическое состояние у женщины"), true);
    assert.equal(isOnTopic(menopause, "Postmenopausal bleeding and endometrial thickness"), true);
    assert.equal(isOnTopic(menopause, "Носовое кровотечение"), false);
    assert.equal(isOnTopic(menopause, "Послеродовое кровотечение"), false);
  });

  it("keeps miscarriage and ectopic pregnancy, drops preeclampsia and VTE", () => {
    assert.equal(isOnTopic(early, "Самопроизвольный выкидыш"), true);
    assert.equal(isOnTopic(early, "Внематочная (эктопическая) беременность"), true);
    assert.equal(isOnTopic(early, "First trimester bleeding and ectopic pregnancy"), true);
    assert.equal(isOnTopic(early, "Преэклампсия. Эклампсия"), false);
    assert.equal(isOnTopic(early, "Акушерская тромбоэмболия"), false);
    assert.equal(isOnTopic(early, "Носовое кровотечение"), false);
  });

  it("keeps leiomyoma and drops ovarian FIGO staging, thyroid nodules, and PROM", () => {
    assert.equal(isOnTopic(figo, "Лейомиома матки"), true);
    assert.equal(isOnTopic(figo, "Миома матки · классификация FIGO"), true);
    assert.equal(isOnTopic(figo, "FIGO classification of uterine fibroids"), true);
    assert.equal(isOnTopic(figo, "FIGO · стадирование яичника"), false);
    assert.equal(isOnTopic(figo, "Тиреотоксикоз с узловым зобом"), false);
    assert.equal(isOnTopic(figo, "Преждевременный разрыв плодных оболочек"), false);
  });

  it("keeps CIN pathway and drops unrelated cervix and aortic documents", () => {
    assert.equal(isOnTopic(cin, "CIN1 · наблюдение vs лечение"), true);
    assert.equal(isOnTopic(cin, "Cervical intraepithelial neoplasia and colposcopy"), true);
    assert.equal(isOnTopic(cin, "Аневризмы грудной и торакоабдоминальной аорты"), false);
    assert.equal(isOnTopic(cin, "Венозный проток · a-wave"), false);
    assert.equal(isOnTopic(cin, "Короткая шейка · пороги CL"), false);
  });

  it("keeps O-RADS and drops BI-RADS", () => {
    assert.equal(isOnTopic(orads, "O-RADS US · категории 0–5"), true);
    assert.equal(isOnTopic(orads, "BI-RADS US · категории 0–6"), false);
  });
});
