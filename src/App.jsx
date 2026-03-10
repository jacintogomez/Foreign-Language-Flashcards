import { useState, useEffect } from "react";
import { ArrowLeft, Upload } from "lucide-react";

const DICTIONARIES = [
    { label: "Chinese", file: "/dicts/chinese.txt" },
    { label: "Japanese", file: "/dicts/japanese.txt" },
    { label: "Korean", file: "/dicts/korean.txt" },
    { label: "Thai", file: "/dicts/thai.txt" },
];

export default function FlashcardApp() {
    const [cards, setCards] = useState([]);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [revealLevel, setRevealLevel] = useState(0); // 0: Foreign only, 1: +Pronunciation, 2: +English
    const [started, setStarted] = useState(false);
    const [history, setHistory] = useState([]);
    const [sessionActive, setSessionActive] = useState(false);
    const [selectedDict, setSelectedDict] = useState("");

    // Add beforeunload event listener when session is active
    useEffect(() => {
        const handleBeforeUnload = (e) => {
            if (sessionActive) {
                e.preventDefault();
                e.returnValue = ''; // Chrome requires returnValue to be set
            }
        };

        window.addEventListener('beforeunload', handleBeforeUnload);

        return () => {
            window.removeEventListener('beforeunload', handleBeforeUnload);
        };
    }, [sessionActive]);

    const handleFileUpload = async (event) => {
        const file = event.target.files[0];
        if (!file) return;

        const text = await file.text();
        const lines = text.split("\n").filter((line) => line.trim());

        const parsedCards = lines
            .map((line) => {
                const trimmed = line.trim();

                // Accepted line input: English ForeignCharacters/Words Pronunciation
                // Find non-ASCII characters (Chinese, Japanese, Korean, Thai, etc.)
                // This regex matches several non-Latin scripts
                const nonAsciiMatch = trimmed.match(
                    /[\u3040-\u309F\u30A0-\u30FF\u4e00-\u9fa5\uAC00-\uD7AF\u0E00-\u0E7F]+/
                );
                if (!nonAsciiMatch) return null;

                const nonAsciiStartIndex = nonAsciiMatch.index;

                // Everything before non-ASCII is assumed to be English
                const english = trimmed.substring(0, nonAsciiStartIndex).trim();

                // Extract all consecutive non-ASCII characters (including spaces and punctuation between them)
                const afterNonAscii = trimmed.substring(nonAsciiStartIndex);
                // Match the target language characters, allowing spaces and common punctuation within
                const nonAsciiEndMatch = afterNonAscii.match(
                    /^[\u3040-\u309F\u30A0-\u30FF\u4e00-\u9fa5\uAC00-\uD7AF\u0E00-\u0E7F\s,，、_/?[\]]+/
                );
                const targetLang = nonAsciiEndMatch ? nonAsciiEndMatch[0].trim() : "";

                // Everything after target language is pronunciation (Pinyin, Romaji, Romanization, RTGS, etc.)
                // If nothing after, pronunciation will be empty string
                const pronunciation = trimmed
                    .substring(
                        nonAsciiStartIndex +
                        (nonAsciiEndMatch ? nonAsciiEndMatch[0].length : 0)
                    )
                    .trim();

                return { english, foreignChars: targetLang, pronunciation: pronunciation };
            })
            .filter((card) => card !== null);

        // Shuffle the cards
        const shuffled = [...parsedCards].sort(() => Math.random() - 0.5);
        setCards(shuffled);
        setStarted(false);
        setCurrentIndex(0);
        setRevealLevel(0);
        setHistory([]);
        setSessionActive(false);
    };

    const handleDictSelect = async (e) => {
        const file = e.target.value;
        setSelectedDict(file);
        if (!file) return;

        const response = await fetch(file);
        const text = await response.text();
        const lines = text.split("\n").filter((line) => line.trim());
        // reuse the same parsing logic from handleFileUpload
        const parsedCards = lines
            .map((line) => {
                const trimmed = line.trim();

                // Accepted line input: English ForeignCharacters/Words Pronunciation
                // Find non-ASCII characters (Chinese, Japanese, Korean, Thai, etc.)
                // This regex matches several non-Latin scripts
                const nonAsciiMatch = trimmed.match(
                    /[\u3040-\u309F\u30A0-\u30FF\u4e00-\u9fa5\uAC00-\uD7AF\u0E00-\u0E7F]+/
                );
                if (!nonAsciiMatch) return null;

                const nonAsciiStartIndex = nonAsciiMatch.index;

                // Everything before non-ASCII is assumed to be English
                const english = trimmed.substring(0, nonAsciiStartIndex).trim();

                // Extract all consecutive non-ASCII characters (including spaces and punctuation between them)
                const afterNonAscii = trimmed.substring(nonAsciiStartIndex);
                // Match the target language characters, allowing spaces and common punctuation within
                const nonAsciiEndMatch = afterNonAscii.match(
                    /^[\u3040-\u309F\u30A0-\u30FF\u4e00-\u9fa5\uAC00-\uD7AF\u0E00-\u0E7F\s,，、_/?[\]]+/
                );
                const targetLang = nonAsciiEndMatch ? nonAsciiEndMatch[0].trim() : "";

                // Everything after target language is pronunciation (Pinyin, Romaji, Romanization, RTGS, etc.)
                // If nothing after, pronunciation will be empty string
                const pronunciation = trimmed
                    .substring(
                        nonAsciiStartIndex +
                        (nonAsciiEndMatch ? nonAsciiEndMatch[0].length : 0)
                    )
                    .trim();

                return { english, foreignChars: targetLang, pronunciation: pronunciation };
            })
            .filter((card) => card !== null);
        const shuffled = [...parsedCards].sort(() => Math.random() - 0.5);
        setCards(shuffled);
        setStarted(false);
        setCurrentIndex(0);
        setRevealLevel(0);
        setHistory([]);
        setSessionActive(false);
    };

    const startStudying = () => {
        setStarted(true);
        setCurrentIndex(0);
        setRevealLevel(0);
        setHistory([]);
        setSessionActive(true);
    };

    const handleCardClick = () => {
        const hasPronunciation =
            currentCard.pronunciation && currentCard.pronunciation.length > 0;
        const maxLevel = hasPronunciation ? 2 : 1;

        if (revealLevel < maxLevel) {
            setHistory([...history, { index: currentIndex, level: revealLevel }]);
            setRevealLevel(revealLevel + 1);
        } else {
            // Move to next card or finish session
            if (currentIndex < cards.length - 1) {
                setHistory([...history, { index: currentIndex, level: revealLevel }]);
                setCurrentIndex(currentIndex + 1);
                setRevealLevel(0);
            } else {
                // Last card fully revealed - disable warning
                setSessionActive(false);
            }
        }
    };

    const handleBack = () => {
        if (history.length === 0) return;

        const lastState = history[history.length - 1];
        setCurrentIndex(lastState.index);
        setRevealLevel(lastState.level);
        setHistory(history.slice(0, -1));
    };

    const handleFinishRestart = () => {
        setSessionActive(false); // Disable warning before resetting
        setStarted(false);
        setCurrentIndex(0);
        setRevealLevel(0);
        setHistory([]);
    };

    const currentCard = cards[currentIndex];

    if (!started) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
                <div className="bg-white rounded-xl shadow-lg p-8 max-w-md w-full">
                    <h1 className="text-3xl font-bold text-gray-800 mb-6 text-center">
                        Foreign Language Flashcards
                    </h1>

                    <div className="space-y-4">
                        {/* Preset dictionaries */}
                        <select
                            value={selectedDict}
                            onChange={(e) => {
                                handleDictSelect(e);
                                // reset file input by clearing cards if switching sources
                            }}
                            className="w-full border border-gray-300 rounded-lg px-4 py-2 text-gray-700 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-400"
                        >
                            <option value="">— Select pre-loaded dictionary —</option>
                            {DICTIONARIES.map((d) => (
                                <option key={d.file} value={d.file}>{d.label}</option>
                            ))}
                        </select>

                        <div className="flex items-center text-gray-400 text-sm gap-2">
                            <hr className="flex-1 border-gray-300" />or<hr className="flex-1 border-gray-300" />
                        </div>

                        <label
                            className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50 transition"
                            onClick={() => setSelectedDict("")}
                        >
                            <Upload className="w-8 h-8 text-gray-400 mb-2" />
                            <span className="text-sm text-gray-600">
                                {cards.length > 0 && !selectedDict ? `${cards.length} cards loaded` : "Upload .txt file"}
                            </span>
                            <input type="file" accept=".txt" onChange={handleFileUpload} className="hidden" />
                        </label>

                        {cards.length > 0 && (
                            <button
                                onClick={startStudying}
                                className="w-full bg-indigo-600 text-white py-3 rounded-lg hover:bg-indigo-700 transition font-medium"
                            >
                                Start Studying
                            </button>
                        )}
                    </div>

                    <p className="text-xs text-gray-500 mt-4 text-center">
                        Format: English Original Pronunciation (one
                        per line)
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
            <div className="max-w-2xl w-full">
                <div className="flex justify-between items-center mb-4">
                    <button
                        onClick={handleBack}
                        disabled={history.length === 0}
                        className="flex items-center gap-2 px-4 py-2 bg-white rounded-lg shadow hover:shadow-md transition disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        Back
                    </button>

                    <span className="text-gray-700 font-medium">
            {currentIndex + 1} / {cards.length}
          </span>
                </div>

                <div
                    onClick={handleCardClick}
                    className="bg-white rounded-xl shadow-xl p-12 min-h-96 flex flex-col items-center justify-center cursor-pointer hover:shadow-2xl transition"
                >
                    <div className="text-center space-y-6">
                        <div className="text-6xl font-bold text-gray-800">
                            {currentCard.foreignChars}
                        </div>

                        {currentCard.pronunciation && revealLevel >= 1 && (
                            <div className="text-3xl text-indigo-600 font-medium">
                                {currentCard.pronunciation}
                            </div>
                        )}

                        {((currentCard.pronunciation && revealLevel >= 2) ||
                            (!currentCard.pronunciation && revealLevel >= 1)) && (
                            <div className="text-2xl text-gray-600">
                                {currentCard.english}
                            </div>
                        )}
                    </div>

                    <div className="mt-8 text-sm text-gray-400">
                        {revealLevel === 0 &&
                            currentCard.pronunciation &&
                            "Click to reveal pronunciation"}
                        {revealLevel === 0 &&
                            !currentCard.pronunciation &&
                            "Click to reveal English"}
                        {revealLevel === 1 &&
                            currentCard.pronunciation &&
                            "Click to reveal English"}
                        {revealLevel === 1 &&
                            !currentCard.pronunciation &&
                            currentIndex < cards.length - 1 &&
                            "Click for next card"}
                        {revealLevel === 1 &&
                            !currentCard.pronunciation &&
                            currentIndex === cards.length - 1 &&
                            "Last card!"}
                        {revealLevel === 2 &&
                            currentIndex < cards.length - 1 &&
                            "Click for next card"}
                        {revealLevel === 2 &&
                            currentIndex === cards.length - 1 &&
                            "Last card!"}
                    </div>
                </div>

                {currentIndex === cards.length - 1 &&
                    ((currentCard.pronunciation && revealLevel === 2) ||
                        (!currentCard.pronunciation && revealLevel === 1)) && (
                        <div className="mt-4 text-center">
                            <button
                                onClick={handleFinishRestart}
                                className="px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition font-medium"
                            >
                                Finish & Restart
                            </button>
                        </div>
                    )}
            </div>
        </div>
    );
}