const { processPayment } = require("./paymentService");

function checkout() {
    processPayment();
}

function cancelCheckout() {
    console.log("Checkout cancelled");
}