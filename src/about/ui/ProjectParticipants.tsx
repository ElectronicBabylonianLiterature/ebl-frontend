import React, { useId } from 'react'

interface Participant {
  readonly name: string
  readonly href?: string
  readonly destination?: string
  readonly detail?: string
}

const oraccProject =
  'https://oracc.museum.upenn.edu/asbp/RLAsb/project/index.html'

const cuneiformists: readonly Participant[] = [
  {
    name: 'Enrique Jiménez',
    href: 'https://www.kw.lmu.de/de/personen/kontaktseite/enrique-jimenez-611e0efd.html',
    detail: ', Principal Investigator',
  },
  {
    name: 'Zsombor Földi',
    href: 'https://www.assyriologie.uni-muenchen.de/personen/mitarbeiter/foeldi/index.html',
    detail: ', Editor',
  },
  {
    name: 'Aino Hätinen',
    href: 'https://www.assyriologie.uni-muenchen.de/personen/mitarbeiter/haetinen/index.html',
    detail: ', Editor',
  },
  {
    name: 'Adrian Heinrich',
    href: 'https://www.ag.geschichte.uni-muenchen.de/personen/personal_ehemalig/heinrich/index.html',
    detail: ', Editor (until 03.2022)',
  },
  {
    name: 'Tonio Mitto',
    href: 'https://www.assyriologie.uni-muenchen.de/personen/mitarbeiter/mitto/index.html',
    detail: ', Editor (PhD student, until 10.2022)',
  },
  {
    name: 'Geraldina Rozzi',
    href: 'https://www.assyriologie.uni-muenchen.de/personen/assistenz/rozzi/index.html',
    detail: ', Editor (since 01.2021)',
  },
]

const developers: readonly Participant[] = [
  {
    name: 'Ilya Khait',
    href: 'https://www.leibniz-zas.de/en/personen/details/khait-ilya/ilya-khait',
    detail: ' (since 03.2022)',
  },
  {
    name: 'Farhan Abdulla',
    href: 'https://github.com/Fabdulla1',
    detail: ' (since 01.2026)',
  },
]

const formerDevelopers: readonly Participant[] = [
  {
    name: 'Jussi Laasonen',
    href: 'https://www.ag.geschichte.uni-muenchen.de/personen/personal_ehemalig/laasonen/index.html',
    detail: ' (until 04.2022)',
  },
  {
    name: 'Fabian Simonjetz',
    href: 'https://orcid.org/0009-0005-2509-7317',
    detail: ' (joined 04.2022)',
  },
]

const studentAssistants: readonly Participant[] = [
  {
    name: 'Yunus Cobanoglu',
    href: 'https://orcid.org/0009-0003-5715-9979',
    detail: ' (Computer Science)',
  },
  {
    name: 'Cyrill Dankwardt',
    href: 'https://www.assyriologie.uni-muenchen.de/personen/hilfskraefte/dankwardt/index.html',
  },
  {
    name: 'Ekaterine Gogokhia',
    href: oraccProject,
    destination: 'ORACC project',
  },
  {
    name: 'Louisa Grill',
    href: 'https://www.ag.geschichte.uni-muenchen.de/personen/mitarbeiter/grill/cv_grill/index.html',
  },
  {
    name: 'Wasim Khatabe',
    href: 'https://de.linkedin.com/in/wasim-khatabe-895b821a0',
    destination: 'LinkedIn',
  },
  {
    name: 'Alexander Kudriavtcev',
    detail: ' (until 2021)',
  },
  {
    name: 'Daniel López-Kuczmik',
    href: 'https://www.assyriologie.uni-muenchen.de/personen/mitarbeiter/lopez/index.html',
  },
  {
    name: 'Mays Al-Rawi',
    href: oraccProject,
    destination: 'ORACC project',
  },
  {
    name: 'Wadieh Zerkly',
    href: 'https://de.linkedin.com/in/wadieh-zerkly-173989a2',
    destination: 'LinkedIn',
  },
]

const externalCollaborators: readonly Participant[] = [
  {
    name: 'Anmar A. Fadhil',
    href: 'https://repository.uobaghdad.edu.iq/researchers/anmar.fadhil.coart',
    detail: ' (University of Baghdad)',
  },
  {
    name: 'Benjamin R. Foster',
    href: 'https://nelc.yale.edu/people/benjamin-foster',
    detail: ' (Yale University)',
  },
  {
    name: 'Alberto Giannese',
    href: 'https://www.albertogiannese.com/resume',
    detail: ' (British Museum)',
  },
  {
    name: 'Carmen Gütschow',
    href: 'https://www.ufgva.uni-heidelberg.de/en/institute-for-pre-and-early-history-and-near-eastern-archaeology/about-us/people',
    destination: 'Heidelberg directory',
  },
  {
    name: 'Ivor Kerslake',
    href: 'https://ahfap.org.uk/ahfap-recognition-1',
    destination: 'AHFAP biography',
    detail: ' (British Museum)',
  },
  {
    name: 'Felix Müller',
    href: 'https://wwwt4.uni-goettingen.de/de/667936.html',
    detail: ' (Universität Göttingen)',
  },
  {
    name: 'Jeremiah Peterson',
    href: 'https://cdli.earth/authors/832',
  },
  {
    name: 'Luis Sáenz',
    href: 'https://www.saw-leipzig.de/en/persons/sainzsantosd',
    detail: ' (Saxon Academy of Sciences and Humanities in Leipzig)',
  },
  {
    name: 'Henry Stadhouders',
    href: 'https://www.phil.uni-wuerzburg.de/en/mageia/fellows/alumni-fellows-1/henry-stadhouders/',
  },
  {
    name: 'Junko Taniguchi',
    href: 'https://cdli.earth/authors/2563',
  },
  {
    name: 'Abraham Winitzer',
    href: 'https://theology.nd.edu/people/abraham-winitzer/',
    detail: ' (University of Notre Dame)',
  },
]

function ParticipantList({
  heading,
  participants,
}: {
  heading: string
  participants: readonly Participant[]
}): JSX.Element {
  const headingId = useId()

  return (
    <>
      <h4 id={headingId}>{heading}</h4>
      <ul aria-labelledby={headingId}>
        {participants.map(({ name, href, destination, detail }) => (
          <li key={name}>
            {href ? (
              <a href={href}>
                {name}
                {destination ? ` (${destination})` : ''}
              </a>
            ) : (
              name
            )}
            {detail}
          </li>
        ))}
      </ul>
    </>
  )
}

export default function ProjectParticipants(): JSX.Element {
  return (
    <div className="team-section">
      <div className="team-section__grid">
        <div className="team-section__card">
          <ParticipantList
            heading="Project's Staff (Cuneiformists)"
            participants={cuneiformists}
          />
        </div>
        <div className="team-section__card">
          <ParticipantList heading="Developers" participants={developers} />
          <ParticipantList
            heading="Former Developers"
            participants={formerDevelopers}
          />
        </div>
        <div className="team-section__card">
          <ParticipantList
            heading="Student Assistants"
            participants={studentAssistants}
          />
        </div>
        <div className="team-section__card">
          <ParticipantList
            heading="External Collaborators"
            participants={externalCollaborators}
          />
        </div>
      </div>
    </div>
  )
}
