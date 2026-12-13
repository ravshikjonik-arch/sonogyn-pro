import { classifyAcog } from "./acog.js";
import { classifyFigo } from "./figo.js";
import { classifyNice } from "./nice.js";
import { DISCLAIMER, result } from "./result.js";

export { DISCLAIMER };

const INTRAPARTUM = new Set(["FIGO_CTG_2015", "NICE_NG229", "ACOG_CPG_10"]);

export function analyze(input) {
  if (!input || (input.examType !== "ANTENATAL" && input.examType !== "INTRAPARTUM")) {
    return result({
      status: "INSUFFICIENT_DATA",
      warnings: ["Выберите тип записи: до родов или в родах."],
      limitations: ["Класс без типа записи не ставится."],
    });
  }

  if (input.signalAdequate === false) {
    return result({
      status: "INSUFFICIENT_DATA",
      protocol: input.protocol ?? null,
      warnings: ["Качество записи отмечено как недостаточное. Класс не ставится."],
      limitations: ["Сначала нужна пригодная для чтения кривая или честно введённые параметры."],
    });
  }

  if (input.examType === "ANTENATAL") {
    return result({
      status: "UNAVAILABLE",
      protocol: "DAWES_REDMAN",
      protocolVersion: "Не реализован. Лицензируемый алгоритм Huntleigh / Sonicaid.",
      explanations: [
        "Для записи до родов эта сборка не запускает NICE NG229, ACOG CPG No. 10 и FIGO 2015: эти документы относятся к родам.",
        "Компьютерный анализ Dawes–Redman отдельно не подменяется упрощённой формулой короткой вариации. Пока нет лицензии и независимой сверки, класс антенатальной записи не ставится.",
      ],
      warnings:
        input.protocol && input.protocol !== "DAWES_REDMAN"
          ? ["Выбранный интранатальный стандарт к антенатальной записи не применён."]
          : [],
      limitations: ["Введённые числа сохранены только на этом экране и никуда не отправляются."],
    });
  }

  if (!INTRAPARTUM.has(input.protocol)) {
    return result({
      status: input.protocol === "DAWES_REDMAN" ? "REJECTED" : "INSUFFICIENT_DATA",
      protocol: input.protocol ?? null,
      warnings: [
        input.protocol === "DAWES_REDMAN"
          ? "Dawes–Redman не используется как класс КТГ в родах."
          : "Выберите один стандарт: FIGO 2015, NICE NG229 или ACOG № 10.",
      ],
      limitations: ["В одном заключении критерии разных стандартов не смешиваются."],
    });
  }

  if (input.protocol === "FIGO_CTG_2015") return classifyFigo(input);
  if (input.protocol === "NICE_NG229") return classifyNice(input);
  return classifyAcog(input);
}
