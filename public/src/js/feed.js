var shareImageButton = document.querySelector("#share-image-button");
var createPostArea = document.querySelector("#create-post");
var closeCreatePostModalButton = document.querySelector(
  "#close-create-post-modal-btn",
);
var sharedMomentsArea = document.querySelector("#shared-moments");

var form = document.querySelector("form");

var titleInput = document.querySelector("#title");
var locationInput = document.querySelector("#location");
var SUPABASE_URL = "https://cuysvewbqjurhoisrucw.supabase.co";
var SUPABASE_KEY = "sb_publishable_ucNhoq9A6Mqt5PDPdiry7g_-XDF4ts-";
var url = SUPABASE_URL + "/rest/v1/posts?select=*";


function openCreatePostModal() {
  if (createPostArea) {
    createPostArea.style.display = "block";
    setTimeout(function () {
      createPostArea.style.transform = "translateY(0)";
    }, 1);
  }

  if (typeof deferredPrompt !== "undefined" && deferredPrompt) {
    deferredPrompt.prompt();

    deferredPrompt.userChoice.then(function (choiceResult) {
      console.log(choiceResult.outcome);
      if (choiceResult.outcome === "dismissed") {
        console.log("El usuario canceló la instalación");
      } else {
        console.log("El usuario instaló la PWA");
      }
    });

    deferredPrompt = null;
  }
}

function closeCreatePostModal() {
  // createPostArea.style.display = "none";
  createPostArea.style.transform = 'translateY(100vh)';
}

shareImageButton.addEventListener("click", openCreatePostModal);

closeCreatePostModalButton.addEventListener("click", closeCreatePostModal);

function clearCards() {
  while (sharedMomentsArea.hasChildNodes()) {
    sharedMomentsArea.removeChild(sharedMomentsArea.lastChild);
  }
}

function createCard(data) {
  var cardWrapper = document.createElement("div");
  cardWrapper.className = "shared-moment-card mdl-card mdl-shadow--2dp";
  var cardTitle = document.createElement("div");
  cardTitle.className = "mdl-card__title";
  cardTitle.style.backgroundImage = 'url(' + data.image + ')';
  // cardTitle.style.backgroundImage = 'url("/src/images/sf-boat.jpg")';
  cardTitle.style.backgroundSize = "cover";
  cardTitle.style.height = "180px";
  cardWrapper.appendChild(cardTitle);
  var cardTitleTextElement = document.createElement("h2");
  cardTitleTextElement.style.color = "white";
  cardTitleTextElement.className = "mdl-card__title-text";
  cardTitleTextElement.textContent = data.title;
  cardTitle.appendChild(cardTitleTextElement);
  var cardSupportingText = document.createElement("div");
  cardSupportingText.className = "mdl-card__supporting-text";
  cardSupportingText.textContent = data.location;
  cardSupportingText.style.textAlign = "center";
  cardWrapper.appendChild(cardSupportingText);
  componentHandler.upgradeElement(cardWrapper);
  sharedMomentsArea.appendChild(cardWrapper);
  var form = document.querySelector("form");
  var titleInput = document.querySelector("#title");
  var locationInput = document.querySelector("#location");
}

// Configuración de Supabase
var SUPABASE_URL = "https://cuysvewbqjurhoisrucw.supabase.co";
var SUPABASE_KEY = "sb_publishable_ucNhoq9A6Mqt5PDPdiry7g_-XDF4ts-";

// Endpoint para consultar la tabla 'posts'
var url = SUPABASE_URL + "/rest/v1/posts?select=*";
var networkDataReceived = false;

function updateUI(data) {
  clearCards();
  if (Array.isArray(data)) {
    for (var i = 0; i < data.length; i++) {
      createCard(data[i]);
    }
  }
}

fetch(url, {
  headers: {
    "apikey": SUPABASE_KEY,
    "Authorization": "Bearer " + SUPABASE_KEY
  }
})
  .then(function (res) {
    return res.json();
  })
  .then(function (data) {
    networkDataReceived = true;
    console.log("From web", data);
    updateUI(data);
  });

  if ("indexedDB" in window) {
    readAllData("posts")
    .then(function (data) {
      if (!networkDataReceived) {
        console.log("From cache", data);
        updateUI(data);
      }
    });
  }

  function sendData() {
    fetch('https://cuysvewbqjurhoisrucw.supabase.co/rest/v1/posts', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'apikey': SUPABASE_KEY,
        'Authorization': 'Bearer ' + SUPABASE_KEY
      },
      body: JSON.stringify({
        title: titleInput.value,
        location: locationInput.value,
        image: 'https://cuysvewbqjurhoisrucw.supabase.co/storage/v1/object/public/post-images/icono_tel.png'
      })
    })
    .then(function (res) {
      console.log('Data enviada a Supabase:', res);
      updateUI();
    })
  }

form.addEventListener('submit', function (event) {
  event.preventDefault();
  if (titleInput.value.trim() === '' || locationInput.value.trim() === '') {
    alert('Please enter valid data!');
    return;
  }
  closeCreatePostModal();
  if ('serviceWorker' in navigator && 'SyncManager' in window) {
    navigator.serviceWorker.ready
      .then(function (sw) {
        var post = {
          id: new Date().toISOString(),
          title: titleInput.value,
          location: locationInput.value
        };
        writeData('sync-posts', post)
          .then(function () {
            return sw.sync.register('sync-new-posts');
          })
          .then(function () {
            var snackbarContainer = document.querySelector('#confirmation-toast');
            var data = { message: 'Your Post was saved for syncing!' };
            snackbarContainer.MaterialSnackbar.showSnackbar(data);
          })
          .catch(function (err) {
            console.log(err);
          });
      });
  } else {
    sendData();
  }
});