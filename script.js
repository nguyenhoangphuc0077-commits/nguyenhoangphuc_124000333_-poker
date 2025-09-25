// Game state
const gameState = {
    deck: [],
    communityCards: [],
    players: [
        { id: 1, name: "Player 1", chips: 1000, cards: [], isActive: true, isFolded: false, currentBet: 0 },
        { id: 2, name: "Player 2", chips: 1000, cards: [], isActive: false, isFolded: false, currentBet: 0 }
    ],
    pot: 0,
    currentBet: 0,
    currentPlayerIndex: 0,
    gamePhase: 'preflop', // preflop, flop, turn, river, showdown
    isGameActive: false
};

// Card suits and values
const suits = ['hearts', 'diamonds', 'clubs', 'spades'];
const values = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];

// DOM Elements
const dealButton = document.getElementById('deal-button');
const checkButton = document.getElementById('check-button');
const callButton = document.getElementById('call-button');
const raiseButton = document.getElementById('raise-button');
const foldButton = document.getElementById('fold-button');
const betAmountInput = document.getElementById('bet-amount');
const potAmountElement = document.getElementById('pot-amount');
const currentBetElement = document.getElementById('current-bet');
const logMessagesElement = document.getElementById('log-messages');

// Initialize the game
function initGame() {
    createDeck();
    updateUI();
    addEventListeners();
}

// Create a deck of cards
function createDeck() {
    gameState.deck = [];
    for (let suit of suits) {
        for (let value of values) {
            gameState.deck.push({ suit, value });
        }
    }
    shuffleDeck();
}

// Shuffle the deck using Fisher-Yates algorithm
function shuffleDeck() {
    for (let i = gameState.deck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [gameState.deck[i], gameState.deck[j]] = [gameState.deck[j], gameState.deck[i]];
    }
}

// Deal cards to players
function dealCards() {
    if (gameState.isGameActive) return;
    
    // Reset game state
    gameState.communityCards = [];
    gameState.pot = 0;
    gameState.currentBet = 0;
    gameState.gamePhase = 'preflop';
    gameState.isGameActive = true;
    
    // Reset players
    gameState.players.forEach(player => {
        player.cards = [];
        player.isFolded = false;
        player.currentBet = 0;
    });
    
    // Deal two cards to each player
    for (let i = 0; i < 2; i++) {
        gameState.players.forEach(player => {
            player.cards.push(gameState.deck.pop());
        });
    }
    
    // Set first player as active
    gameState.currentPlayerIndex = 0;
    gameState.players[0].isActive = true;
    gameState.players[1].isActive = false;
    
    // Update UI
    updateUI();
    addLogMessage("Cards have been dealt. Player 1's turn.");
    
    // Enable player action buttons
    enableActionButtons(true);
    dealButton.disabled = true;
}

// Deal community cards based on game phase
function dealCommunityCards() {
    if (gameState.gamePhase === 'preflop') {
        // Deal flop (3 cards)
        for (let i = 0; i < 3; i++) {
            gameState.communityCards.push(gameState.deck.pop());
        }
        gameState.gamePhase = 'flop';
        addLogMessage("Flop has been dealt: 3 community cards");
    } else if (gameState.gamePhase === 'flop') {
        // Deal turn (1 card)
        gameState.communityCards.push(gameState.deck.pop());
        gameState.gamePhase = 'turn';
        addLogMessage("Turn has been dealt: 4th community card");
    } else if (gameState.gamePhase === 'turn') {
        // Deal river (1 card)
        gameState.communityCards.push(gameState.deck.pop());
        gameState.gamePhase = 'river';
        addLogMessage("River has been dealt: 5th community card");
    } else if (gameState.gamePhase === 'river') {
        // Showdown
        gameState.gamePhase = 'showdown';
        determineWinner();
        return;
    }
    
    // Reset current bet for new round
    gameState.currentBet = 0;
    gameState.players.forEach(player => {
        player.currentBet = 0;
    });
    
    // Switch to first active player
    switchToNextActivePlayer();
    updateUI();
}

// Player actions
function playerCheck() {
    if (gameState.currentBet === 0) {
        addLogMessage(`${gameState.players[gameState.currentPlayerIndex].name} checks.`);
        switchToNextPlayer();
    } else {
        addLogMessage("Cannot check when there is a current bet. Please call or fold.");
    }
}

function playerCall() {
    const player = gameState.players[gameState.currentPlayerIndex];
    const callAmount = gameState.currentBet - player.currentBet;
    
    if (callAmount > player.chips) {
        addLogMessage("Not enough chips to call. You must fold.");
        return;
    }
    
    player.chips -= callAmount;
    player.currentBet = gameState.currentBet;
    gameState.pot += callAmount;
    
    addLogMessage(`${player.name} calls ${callAmount}.`);
    switchToNextPlayer();
}

function playerRaise() {
    const player = gameState.players[gameState.currentPlayerIndex];
    const raiseAmount = parseInt(betAmountInput.value);
    const totalBetAmount = gameState.currentBet - player.currentBet + raiseAmount;
    
    if (raiseAmount < 10) {
        addLogMessage("Minimum raise is 10 chips.");
        return;
    }
    
    if (totalBetAmount > player.chips) {
        addLogMessage("Not enough chips to raise.");
        return;
    }
    
    player.chips -= totalBetAmount;
    player.currentBet = gameState.currentBet + raiseAmount;
    gameState.currentBet = player.currentBet;
    gameState.pot += totalBetAmount;
    
    addLogMessage(`${player.name} raises to ${gameState.currentBet}.`);
    switchToNextPlayer();
}

function playerFold() {
    const player = gameState.players[gameState.currentPlayerIndex];
    player.isFolded = true;
    addLogMessage(`${player.name} folds.`);
    
    // Check if game should end
    const activePlayers = gameState.players.filter(p => !p.isFolded);
    if (activePlayers.length === 1) {
        // Only one player left, they win
        gameState.gamePhase = 'showdown';
        determineWinner();
    } else {
        switchToNextPlayer();
    }
}

// Switch to next active player
function switchToNextPlayer() {
    // Check if betting round is complete
    const activePlayers = gameState.players.filter(p => !p.isFolded);
    const allBetsEqual = activePlayers.every(p => p.currentBet === gameState.currentBet);
    
    if (allBetsEqual && activePlayers.length > 1) {
        // All active players have matched the bet, proceed to next phase
        dealCommunityCards();
    } else {
        // Continue with next player
        switchToNextActivePlayer();
    }
    
    updateUI();
}

// Switch to next active player
function switchToNextActivePlayer() {
    gameState.players[gameState.currentPlayerIndex].isActive = false;
    
    do {
        gameState.currentPlayerIndex = (gameState.currentPlayerIndex + 1) % gameState.players.length;
    } while (gameState.players[gameState.currentPlayerIndex].isFolded);
    
    gameState.players[gameState.currentPlayerIndex].isActive = true;
    updateUI();
}

// Determine the winner
function determineWinner() {
    // Simple implementation - just compare hand values
    const activePlayers = gameState.players.filter(p => !p.isFolded);
    
    if (activePlayers.length === 1) {
        // Only one player left, they win
        const winner = activePlayers[0];
        winner.chips += gameState.pot;
        addLogMessage(`${winner.name} wins ${gameState.pot} chips!`);
    } else {
        // Compare hands (simplified - in a real game, you'd evaluate hand rankings)
        // For this demo, we'll just pick a random winner
        const winnerIndex = Math.floor(Math.random() * activePlayers.length);
        const winner = activePlayers[winnerIndex];
        winner.chips += gameState.pot;
        addLogMessage(`${winner.name} wins ${gameState.pot} chips with a better hand!`);
    }
    
    // Reset game
    resetGame();
}

// Reset the game for a new round
function resetGame() {
    gameState.isGameActive = false;
    gameState.communityCards = [];
    gameState.pot = 0;
    gameState.currentBet = 0;
    gameState.gamePhase = 'preflop';
    
    gameState.players.forEach(player => {
        player.cards = [];
        player.isFolded = false;
        player.currentBet = 0;
        player.isActive = false;
    });
    
    createDeck();
    enableActionButtons(false);
    dealButton.disabled = false;
    updateUI();
    addLogMessage("Game over. Click 'Deal Cards' to start a new game.");
}

// Update the UI based on game state
function updateUI() {
    // Update player info
    gameState.players.forEach(player => {
        const playerChipsElement = document.getElementById(`player${player.id}-chips`);
        const playerStatusElement = document.getElementById(`player${player.id}-status`);
        
        playerChipsElement.textContent = player.chips;
        
        if (player.isFolded) {
            playerStatusElement.textContent = "Folded";
            playerStatusElement.style.color = "#f44336";
        } else if (player.isActive) {
            playerStatusElement.textContent = "Your Turn";
            playerStatusElement.style.color = "#4caf50";
        } else {
            playerStatusElement.textContent = "Waiting";
            playerStatusElement.style.color = "#ffcc00";
        }
        
        // Update player cards display
        const playerCardElements = document.querySelectorAll(`#player-${player.id} .player-cards .card-placeholder`);
        playerCardElements.forEach((placeholder, index) => {
            if (player.cards[index]) {
                const card = player.cards[index];
                placeholder.innerHTML = `
                    <div class="card ${getSuitColor(card.suit)}">
                        <div class="card-value">${card.value}</div>
                        <div class="card-suit">${getSuitSymbol(card.suit)}</div>
                    </div>
                `;
            } else {
                placeholder.innerHTML = "?";
                placeholder.style.background = "rgba(255, 255, 255, 0.1)";
                placeholder.style.border = "2px dashed rgba(255, 255, 255, 0.3)";
            }
        });
    });
    
    // Update community cards
    const communityCardElements = document.querySelectorAll('#community-cards .card-placeholder');
    communityCardElements.forEach((placeholder, index) => {
        if (gameState.communityCards[index]) {
            const card = gameState.communityCards[index];
            placeholder.innerHTML = `
                <div class="card ${getSuitColor(card.suit)}">
                    <div class="card-value">${card.value}</div>
                    <div class="card-suit">${getSuitSymbol(card.suit)}</div>
                </div>
            `;
        } else {
            placeholder.innerHTML = "?";
            placeholder.style.background = "rgba(255, 255, 255, 0.1)";
            placeholder.style.border = "2px dashed rgba(255, 255, 255, 0.3)";
        }
    });
    
    // Update game info
    potAmountElement.textContent = gameState.pot;
    currentBetElement.textContent = gameState.currentBet;
    
    // Update button states based on game state
    if (gameState.isGameActive) {
        const currentPlayer = gameState.players[gameState.currentPlayerIndex];
        checkButton.disabled = gameState.currentBet > 0;
        callButton.disabled = gameState.currentBet === 0 || gameState.currentBet === currentPlayer.currentBet;
        
        const callAmount = gameState.currentBet - currentPlayer.currentBet;
        callButton.textContent = `Call (${callAmount})`;
    }
}

// Get suit symbol for display
function getSuitSymbol(suit) {
    switch(suit) {
        case 'hearts': return '♥';
        case 'diamonds': return '♦';
        case 'clubs': return '♣';
        case 'spades': return '♠';
        default: return '';
    }
}

// Get suit color for styling
function getSuitColor(suit) {
    return (suit === 'hearts' || suit === 'diamonds') ? 'red' : 'black';
}

// Enable or disable action buttons
function enableActionButtons(enabled) {
    checkButton.disabled = !enabled;
    callButton.disabled = !enabled;
    raiseButton.disabled = !enabled;
    foldButton.disabled = !enabled;
}

// Add message to game log
function addLogMessage(message) {
    const timestamp = new Date().toLocaleTimeString();
    const logEntry = document.createElement('div');
    logEntry.innerHTML = `<span class="timestamp">[${timestamp}]</span> ${message}`;
    logMessagesElement.appendChild(logEntry);
    logMessagesElement.scrollTop = logMessagesElement.scrollHeight;
}

// Add event listeners
function addEventListeners() {
    dealButton.addEventListener('click', dealCards);
    checkButton.addEventListener('click', playerCheck);
    callButton.addEventListener('click', playerCall);
    raiseButton.addEventListener('click', playerRaise);
    foldButton.addEventListener('click', playerFold);
}

// Initialize the game when the page loads
document.addEventListener('DOMContentLoaded', initGame);