import type { CardKind } from "@boom/engine"
import type { JSX } from "react"
import { AllumetteMouillee } from "./AllumetteMouillee"
import { BobineDeFil } from "./BobineDeFil"
import { BoulonRouille } from "./BoulonRouille"
import { BoutDeFicelle } from "./BoutDeFicelle"
import { ColisPiege } from "./ColisPiege"
import { Contrordre } from "./Contrordre"
import { CoupeMeche } from "./CoupeMeche"
import { FondDeCaisse } from "./FondDeCaisse"
import { FourreTout } from "./FourreTout"
import { GrandChambard } from "./GrandChambard"
import { LongueVue } from "./LongueVue"
import { MainHabile } from "./MainHabile"
import { MegaPetard } from "./MegaPetard"
import { PatateChaude } from "./PatateChaude"
import { Planque } from "./Planque"
import { Tribut } from "./Tribut"
import { VieuxRessort } from "./VieuxRessort"

/** One drawing per kind of card: the type rejects a missing one. */
export const CARD_ART: Record<CardKind, () => JSX.Element> = {
  "mega-petard": MegaPetard,
  "coupe-meche": CoupeMeche,
  "patate-chaude": PatateChaude,
  "colis-piege": ColisPiege,
  planque: Planque,
  "longue-vue": LongueVue,
  "main-habile": MainHabile,
  "grand-chambard": GrandChambard,
  "fond-de-caisse": FondDeCaisse,
  tribut: Tribut,
  contrordre: Contrordre,
  "boulon-rouille": BoulonRouille,
  "bobine-de-fil": BobineDeFil,
  "allumette-mouillee": AllumetteMouillee,
  "bout-de-ficelle": BoutDeFicelle,
  "vieux-ressort": VieuxRessort,
  "fourre-tout": FourreTout,
}
