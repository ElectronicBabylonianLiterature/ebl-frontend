import React from 'react'
import { LiteratureRedirectBox } from 'common/ui/LiteratureRedirectBox'

const externalIcon = 'pointer__hover my-2 fas fa-external-link-square-alt'

export const CdaCredit = (
  <LiteratureRedirectBox
    authors="Black, J.; George, A.R.; Postgate, N."
    book="A Concise Dictionary of Akkadian"
    subtitle="Second (corrected) printing. SANTAG Arbeiten und Untersuchungen zur Keilschriftkunde 5. Wiesbaden: Harrassowitz, ²2000"
    notelink=""
    note="By permission from Harrassowitz"
    link="https://www.harrassowitz-verlag.de/isbn_978-3-447-04264-2.ahtml"
    icon="pointer__hover my-2 fas fa-shopping-cart fa-2x"
  />
)

export const CdaAddendaCredit = (
  <LiteratureRedirectBox
    authors="Postgate, N.; Worthington, M."
    book="A Concise Dictionary of Akkadian (Justifications, Addenda and Corrigenda)"
    notelink=""
    subtitle="2003–2011"
    note="By permission from the authors"
    link="https://www.soas.ac.uk/cda-archive/"
    icon={externalIcon}
  />
)

export const AfoRegisterCredit = (
  <LiteratureRedirectBox
    authors="Sommerfeld, W."
    book="Akkadische Glossare und Indizes"
    notelink="https://creativecommons.org/licenses/by-nd/4.0/"
    subtitle="Version 1.1 (26. Mai 2021)"
    note="CC BY-ND 4.0"
    link="https://www.uni-marburg.de/cnms/forschung/dnms/apps/agi"
    icon={externalIcon}
  />
)

export const SadCredit = (
  <LiteratureRedirectBox
    authors="Streck, M.P."
    book="Supplement to the Akkadian Dictionaries"
    notelink="https://creativecommons.org/licenses/by-sa/3.0/"
    subtitle="2013–"
    note="CC BY-SA 3.0"
    link="https://www.gkr.uni-leipzig.de/altorientalisches-institut/forschung/supplement-to-the-akkadian-dictionaries"
    icon={externalIcon}
  />
)

export const DalCredit = (
  <LiteratureRedirectBox
    authors="Sommerfeld, W."
    book="Digital Akkadian Lexicon (DAL)"
    notelink="https://creativecommons.org/licenses/by-nc/4.0/"
    subtitle="Letter P. Version 1.1. Marburg: Centrum für Nah- und Mittelost-Studien, 2026"
    note="CC BY-NC 4.0"
    link="https://dnms.org/dal/p"
    icon={externalIcon}
  />
)

export const LadCredit = (
  <LiteratureRedirectBox
    authors="Sächsische Akademie der Wissenschaften zu Leipzig"
    book="Leipzig Akkadian Dictionary (LAD)"
    notelink="https://creativecommons.org/licenses/by-nc-nd/4.0/"
    subtitle="Leipzig"
    note="CC BY-NC-ND 4.0"
    link="https://lad.saw-leipzig.de/"
    icon={externalIcon}
  />
)
