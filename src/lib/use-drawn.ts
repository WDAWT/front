import {
  keepPreviousData,
  useQuery,
  type QueryKey,
} from "@tanstack/react-query"
import { useState } from "react"

import { queryClient } from "./query-client"
import { useDebounced } from "./use-debounced"

/** The API draws what is chosen, a moment after the last change. */
const PAUSE = 300

type Options<Question, Data> = {
  /** The choices that change the numbers, once the last answer is known. */
  questionOf: (last?: Data) => Question
  /** The answer to the first question, which the page already has. */
  saved?: Data
  /** How to ask the API. */
  optionsOf: (question: Question | undefined) => {
    queryKey: QueryKey
    queryFn: (context: { signal: AbortSignal }) => Promise<Data>
  }
}

/**
 * What the form of a chart draws. Until the next answer, the last drawing stays, with the choices
 * that it answers.
 */
export function useDrawn<Question, Data>({
  questionOf,
  saved,
  optionsOf,
}: Options<Question, Data>) {
  const [first] = useState(() => JSON.stringify(questionOf()))
  const [drawn, setDrawn] = useState<
    { question: Question; data: Data } | undefined
  >(() =>
    saved === undefined ? undefined : { question: questionOf(), data: saved }
  )
  const asked = useDebounced(JSON.stringify(questionOf(drawn?.data)), PAUSE)
  const question = JSON.parse(asked) as Question

  // The page already has the answer to the first one.
  const known = asked === first ? saved : undefined
  const isKnown = known !== undefined
  const answer = useQuery({
    ...optionsOf(isKnown ? undefined : question),
    enabled: !isKnown,
    // The last drawing stays while the next one loads.
    placeholderData: keepPreviousData,
  })

  /** Now, without waiting for the pause. */
  async function answerTo(question: Question): Promise<Data> {
    const isDrawn = JSON.stringify(question) === JSON.stringify(drawn?.question)
    return drawn && isDrawn
      ? drawn.data
      : await queryClient.fetchQuery(optionsOf(question))
  }

  const data = known ?? (answer.isPlaceholderData ? undefined : answer.data)
  if (data !== undefined && data !== drawn?.data) setDrawn({ question, data })
  return { drawn, answer, answerTo }
}
