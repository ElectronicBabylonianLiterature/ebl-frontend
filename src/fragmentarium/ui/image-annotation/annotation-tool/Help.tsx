import { Popover } from 'react-bootstrap'
import _ from 'lodash'
import React from 'react'

export default function Help(): JSX.Element {
  return (
    <Popover
      id={_.uniqueId('Help-')}
      title="Annotation Help"
      style={{ maxWidth: 'min(28rem, 95vw)' }}
    >
      <Popover.Body>
        <p>
          Check the photograph ID before editing. Drag a box, then select a
          reading. Press <kbd>Esc</kbd> to cancel a selection.
        </p>
        <ul>
          <li>
            Hold <kbd>Shift</kbd> while dragging or choose <b>Pan</b> to move
            the photograph. Use <b>1:1</b> for native detail when available.
          </li>
          <li>
            Tap a box or choose it from the list to change its reading. Use the
            coordinate fields to draw, move or resize a box.
            <b> Show Card</b> displays the reading when you hover over a box.
          </li>
          <li>
            <b>Automatic Selection</b> creates blank boxes. Changing a reading
            in this mode can also replace readings in boxes to its right. Review
            the entire line before saving.
          </li>
          <li>
            <b>Generate Annotations</b> adds suggested boxes. Review them and
            select <b>Save</b> to commit all changes to this photograph.
          </li>
          <li>
            Use Delete selected box or the card’s Delete button. Deletion saves
            immediately unless you have unsaved edits. In that case, select Save
            to commit your changes.
          </li>
        </ul>
        <p>
          If the photograph, text or saved annotations change while you are
          editing, download your draft before reloading. Compare it with the
          current version before making any further changes.
        </p>
      </Popover.Body>
    </Popover>
  )
}
