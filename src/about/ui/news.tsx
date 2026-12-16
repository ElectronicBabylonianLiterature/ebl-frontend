import React, { useEffect, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import { Container } from 'react-bootstrap'
import NewsletterTimeline from 'about/ui/NewsletterTimeline'
import { useHistory } from 'router/compat'
import 'about/ui/news.sass'
import { newsletters, Newsletter } from 'about/ui/newsletters'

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

const onHistoryChange = ({
  activeNewsletter,
  setActiveNewsletter,
  pathname,
}: {
  activeNewsletter: Newsletter
  setActiveNewsletter: React.Dispatch<React.SetStateAction<Newsletter>>
  pathname: string
}): void => {
  const newsletterNumber = parseInt(
    pathname.substring(pathname.lastIndexOf('/') + 1),
    10,
  )
  if (newsletterNumber !== activeNewsletter.number) {
    setActiveNewsletter(getActiveNewsletter(newsletterNumber))
  }
}

function getActiveNewsletter(activeNewsletterNumber?: number): Newsletter {
  let newsletter: Newsletter | undefined
  if (activeNewsletterNumber) {
    newsletter = newsletters.find(
      (newsletter) => newsletter.number === activeNewsletterNumber,
    )
  }
  return newsletter ?? newsletters[0]
}

export default function AboutNews({
  activeNewsletterNumber,
}: {
  activeNewsletterNumber?: number
}): JSX.Element {
  const [newsletterMarkdown, setNewsletterMarkdown] = useState('')
  const [activeNewsletter, setActiveNewsletter] = useState(
    getActiveNewsletter(activeNewsletterNumber),
  )
  const history = useHistory()

  useEffect(() => {
    setNewsletterMarkdown(activeNewsletter.content)
  }, [activeNewsletter])

  useEffect(() => {
    onHistoryChange({
      activeNewsletter,
      setActiveNewsletter,
      pathname: history.location.pathname,
    })
  }, [activeNewsletter, history.location.pathname, setActiveNewsletter])

  const handleSelectNewsletter = (newsletter: Newsletter) => {
    history.push(`${newsUrl}${newsletter.number}`)
    setActiveNewsletter(newsletter)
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
                <ReactMarkdown components={markdownComponents}>
                  {newsletterMarkdown}
                </ReactMarkdown>
              </div>
            </article>
          </main>
        </div>
      </Container>
    </>
  )
}
