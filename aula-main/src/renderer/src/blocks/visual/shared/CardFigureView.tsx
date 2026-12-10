// The card front in review and on paper. Part names and the author's molecule source are answer-side metadata.
import { hasUnavailableMolecule } from '@engine/drawing/molecule'
import { UnavailableMolecule } from './UnavailableMolecule'
import { cardFigurePromptAlt } from '@engine/content/cardFigurePrompt'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { cardTargetPart, type CardFigure } from '@shared/schema/cards'
import { effectiveAspect } from '@shared/schema/visual'
import { canvasSize } from '@engine/drawing/shapes'
import { regionPath } from '../lib/figure'
import { makeTransform } from '../lib/viewTransform'
import { DrawingCanvas } from './DrawingCanvas'
import { useSize } from './ui'

type CardFigureViewProps = { figure: CardFigure; assetUrl: (id: string) => string; print?: boolean }

export function CardFigureView(props: CardFigureViewProps) {
  const { asset, drawing } = props.figure
  if (!asset && drawing && hasUnavailableMolecule(drawing.items)) return <UnavailableMolecule />
  return <CardImage {...props} />
}

function CardImage({ figure, assetUrl, print = false }: CardFigureViewProps) {
  const { t } = useTranslation('study')
  const [box, size] = useSize<HTMLDivElement>()
  const [natural, setNatural] = useState<{ id: string; aspect: number }>()
  // Older courses can have both. Keep the image which the original review screen showed.
  const drawing = figure.asset ? undefined : figure.drawing
  const { W, H } = canvasSize(drawing?.width ?? 0, drawing?.height ?? 0)
  const aspect = drawing ? W / H : natural?.id === figure.asset && natural ? natural.aspect : effectiveAspect({ aspect: figure.aspect })
  const extent = { width: 400, height: 400 / aspect }
  const target = cardTargetPart(figure)
  const accessible = target ? t('cards.markedFigure', { x: Math.round(target.x * 100), y: Math.round(target.y * 100) }) : t('cards.studyFigure')
  const label = [cardFigurePromptAlt(figure), accessible].filter(Boolean).join(' ')
  if (!figure.asset && !drawing) return <span>{label}</span>
  return (
    <div ref={box} role="img" aria-label={label} className="relative mx-auto w-full shrink-0 select-none overflow-hidden" style={{ aspectRatio: aspect, maxWidth: `min(100%, ${print ? '1.5in' : '150px'} * ${aspect}, 420px)` }}>
      <div aria-hidden="true" inert className="absolute inset-0">
        {drawing ? <DrawingCanvas items={drawing.items} W={W} H={H} pixelWidth={size.width || extent.width} hand={drawing.style === 'hand'} animate={false} /> :
          <img src={assetUrl(figure.asset!)} alt="" className="block h-full w-full object-contain" onLoad={({ currentTarget: img }) => {
            if (img.naturalHeight) setNatural({ id: figure.asset!, aspect: img.naturalWidth / img.naturalHeight })
          }} />}
        {target && <svg aria-hidden="true" viewBox={`0 0 ${extent.width} ${extent.height}`} className="absolute inset-0 h-full w-full">
          <path d={regionPath(target, makeTransform(extent, extent))} fill="rgba(244,146,51,.16)" stroke="#be560d" strokeWidth="2" vectorEffect="non-scaling-stroke" />
        </svg>}
      </div>
    </div>
  )
}
