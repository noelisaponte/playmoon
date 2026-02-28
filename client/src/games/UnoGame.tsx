import UnoCard from "../components/UnoCard";

export default function UnoGame() {
    return (
        <div className="content spacedSection">
            <div className="horizontalSection flexCenter scrollableX">
                <UnoCard color="red" value="5" />
                <UnoCard color="green" value="2" />
                <UnoCard color="blue" value="0" />
                <UnoCard color="yellow" value="9" />
            </div>
            <div className="horizontalSection flexCenter scrollableX"
                style={{ gap: '12rem' }}>
                <div className="verticalSection flexCenter scrollableX">
                    <UnoCard color="red" value="5" />
                    <UnoCard color="green" value="2" />
                    <UnoCard color="blue" value="0" />
                    <UnoCard color="yellow" value="9" />
                </div>
                <UnoCard color="red" value="5" />
                <UnoCard color="red" value="5" />
                <div className="verticalSection flexCenter scrollableX">
                    <UnoCard color="red" value="5" />
                    <UnoCard color="green" value="2" />
                    <UnoCard color="blue" value="0" />
                    <UnoCard color="yellow" value="9" />
                </div>
            </div>
            <div className="horizontalSection flexCenter scrollableX">
                <UnoCard color="red" value="5" />
                <UnoCard color="green" value="2" />
                <UnoCard color="blue" value="0" />
                <UnoCard color="yellow" value="9" />
            </div>
        </div>
    )
}