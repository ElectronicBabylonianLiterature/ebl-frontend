import React from 'react'
import ReactMarkdown from 'react-markdown'
import { Container } from 'react-bootstrap'
import { useMatch } from 'react-router-dom'
import NewsletterTimeline from 'about/ui/NewsletterTimeline'
import { useHistory } from 'router/compat'
import 'about/ui/news.sass'
import { newsletters, Newsletter, NewsletterIssue } from 'about/ui/newsletters'
import withData from 'http/withData'

const markdownComponents: React.ComponentProps<
  typeof ReactMarkdown
>['components'] = {
  h1: 'h2',
}

const message = `**Get the most out of eBL!**  
We will be hosting regular Zoom sessions to showcase its features and tools. 
These sessions will include a Q&A – please feel free to submit questions in 
advance per [e-mail](mailto:${process.env.REACT_APP_INFO_EMAIL}).
`

const newsUrl = '/about/news/'

const NewsletterBody = withData<{ issue: NewsletterIssue }, object, string>(
  ({ data }) => (
    <ReactMarkdown components={markdownComponents}>{data}</ReactMarkdown>
  ),
  async ({ issue }) => {
    try {
      return (await issue.load()).default
    } catch {
      throw new Error(`Could not load Newsletter #${issue.number}.`)
    }
  },
  { retry: true },
)

export default function AboutNews({
  activeNewsletterNumber,
}: {
  activeNewsletterNumber?: number
}): JSX.Element {
  const history = useHistory()
  const match = useMatch(`${newsUrl}:number`)
  const issueNumber = Number(match?.params.number ?? activeNewsletterNumber)
  const activeNewsletter =
    newsletters.find((issue) => issue.number === issueNumber) ?? newsletters[0]

  const handleSelectNewsletter = (newsletter: Newsletter): void => {
    history.push(`${newsUrl}${newsletter.number}`)
  }

  return (
    <>
      <div className="border border-dark m-3 p-2">
        <ReactMarkdown components={markdownComponents}>{message}</ReactMarkdown>
      </div>
      <Container>
        <div className="news-layout">
          <aside className="news-layout__sidebar">
            <NewsletterTimeline
              newsletters={newsletters}
              activeNewsletter={activeNewsletter}
              onSelectNewsletter={handleSelectNewsletter}
            />
          </aside>
          <main className="news-layout__content">
            <article className="newsletter-article">
              <header className="newsletter-article__header">
                <div className="newsletter-article__badge">
                  Newsletter #{activeNewsletter.number}
                </div>
                <time className="newsletter-article__date">
                  {activeNewsletter.date.toLocaleDateString('en-US', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                  })}
                </time>
              </header>
              <div className="newsletter-article__body">
                <NewsletterBody
                  key={activeNewsletter.number}
                  issue={activeNewsletter}
                />
              </div>
            </article>
          </main>
        </div>
      </Container>
    </>
  )
}
