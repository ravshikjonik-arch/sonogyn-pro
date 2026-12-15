"use client";

import { useEffect, useState } from "react";

import {
  CRL_DATING_MODEL_STORAGE_KEY,
  readCrlDatingModel,
  type CrlDatingModel,
} from "@repo/medical-calculations";

export function useCrlDatingModel(): [CrlDatingModel, (next: CrlDatingModel) => void] {
  const [model, setModel] = useState<CrlDatingModel>("hadlock1992");

  useEffect(() => {
    setModel(readCrlDatingModel(window.localStorage.getItem(CRL_DATING_MODEL_STORAGE_KEY)));
  }, []);

  const choose = (next: CrlDatingModel) => {
    setModel(next);
    window.localStorage.setItem(CRL_DATING_MODEL_STORAGE_KEY, next);
  };

  return [model, choose];
}
