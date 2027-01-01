import { browserAudienceSQL, browserViewSQL } from '../src/lib/traffic-contract';
import { productSuccessSQL } from '../src/lib/measurement-contract';

const guide = "(page LIKE '/learn/%' OR page LIKE '/compare/%' OR page LIKE '/blog/%')";
const destinations = "('/bazi/','/iching/','/tarot/','/ziwei/','/daily/','/agent/')";

/** Each stage is observed in order on the same session and selected tool, inside the report window. */
export const guideJourneySQL = `
WITH observed AS (
  SELECT session_id,occurred_at,page,entry_page,event,action,destination_page,
    ${browserViewSQL} AS view, ${browserAudienceSQL} AS browser,
    ${productSuccessSQL} AS success
  FROM events WHERE $WHERE AND session_id IS NOT NULL
),
landed AS (
  SELECT session_id, MIN(occurred_at) AS entered_at
  FROM observed WHERE view AND page=entry_page AND ${guide}
  GROUP BY session_id
),
clicked AS (
  SELECT event.session_id, event.destination_page AS tool_page, MIN(event.occurred_at) AS clicked_at
  FROM observed AS event JOIN landed AS entry ON event.session_id=entry.session_id
  WHERE event.browser AND event.event='cta_click'
    AND event.action IN ('article-tool','article-guide-agent')
    AND event.destination_page IN ${destinations}
    AND event.occurred_at>=entry.entered_at
    AND ${guide}
  GROUP BY event.session_id,event.destination_page
),
opened AS (
  SELECT click.session_id,click.tool_page,MIN(event.occurred_at) AS opened_at
  FROM clicked AS click JOIN observed AS event ON event.session_id=click.session_id
    AND event.page=click.tool_page AND event.occurred_at>=click.clicked_at AND event.view
  GROUP BY click.session_id,click.tool_page
),
confirmed AS (
  SELECT DISTINCT visit.session_id
  FROM opened AS visit JOIN observed AS event ON event.session_id=visit.session_id
    AND event.page=visit.tool_page AND event.occurred_at>=visit.opened_at AND event.success
)
SELECT (SELECT COUNT(*) FROM landed) AS entries,
  (SELECT COUNT(DISTINCT session_id) FROM clicked) AS tool_clicks,
  (SELECT COUNT(DISTINCT session_id) FROM opened) AS tool_opens,
  (SELECT COUNT(*) FROM confirmed) AS confirmed_successes`;
