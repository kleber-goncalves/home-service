import { motion, useTransform } from "framer-motion";

function RevealWord({ word, progress, range }) {
    const opacity = useTransform(progress, range, [0, 1]);

    return (
        <span className="text-reveal-word">
            <span className="text-reveal-word-base" aria-hidden="true">{word}</span>
            <motion.span className="text-reveal-word-active" style={{ opacity }}>
                {word}
            </motion.span>
        </span>
    );
}

export default function TextRevealByWord({
    lines = [],
    progress,
    reducedMotion = false,
    lineClassName = "text-reveal-line",
}) {
    const wordsByLine = lines
        .filter((line) => typeof line === "string" && line.trim())
        .map((line) => line.trim().split(/\s+/).filter(Boolean));
    const totalWords = wordsByLine.reduce((total, words) => total + words.length, 0);

    if (totalWords === 0) return null;

    if (reducedMotion || !progress) {
        return (
            <>
                {wordsByLine.map((words, lineIndex) => (
                    <span className={lineClassName} key={`line-${lineIndex}`}>
                        {words.join(" ")}
                    </span>
                ))}
            </>
        );
    }

    const wordOffsets = wordsByLine.map((_, lineIndex) =>
        wordsByLine.slice(0, lineIndex).reduce((count, words) => count + words.length, 0),
    );

    return (
        <>
            {wordsByLine.map((words, lineIndex) => (
                <span className={lineClassName} key={`line-${lineIndex}`}>
                    {words.map((word, index) => {
                        const wordIndex = wordOffsets[lineIndex] + index;
                        const range = [
                            wordIndex / totalWords,
                            (wordIndex + 1) / totalWords,
                        ];

                        return (
                            <RevealWord
                                key={`word-${lineIndex}-${index}`}
                                word={word}
                                progress={progress}
                                range={range}
                            />
                        );
                    })}
                </span>
            ))}
        </>
    );
}
