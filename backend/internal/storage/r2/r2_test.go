package r2

import (
	"bytes"
	"context"
	"errors"
	"io"
	"strings"
	"testing"

	"github.com/aws/aws-sdk-go-v2/service/s3"
)

type s3ClientStub struct {
	putInput    *s3.PutObjectInput
	deleteInput *s3.DeleteObjectInput
	getInput    *s3.GetObjectInput
	putErr      error
	deleteErr   error
	getErr      error
	getOutput   *s3.GetObjectOutput
	body        []byte
}

func (s *s3ClientStub) PutObject(_ context.Context, input *s3.PutObjectInput, _ ...func(*s3.Options)) (*s3.PutObjectOutput, error) {
	s.putInput = input
	s.body, _ = io.ReadAll(input.Body)
	return &s3.PutObjectOutput{}, s.putErr
}

func (s *s3ClientStub) DeleteObject(_ context.Context, input *s3.DeleteObjectInput, _ ...func(*s3.Options)) (*s3.DeleteObjectOutput, error) {
	s.deleteInput = input
	return &s3.DeleteObjectOutput{}, s.deleteErr
}

func (s *s3ClientStub) GetObject(_ context.Context, input *s3.GetObjectInput, _ ...func(*s3.Options)) (*s3.GetObjectOutput, error) {
	s.getInput = input
	return s.getOutput, s.getErr
}

func TestUploadStoresWebPAndReturnsPublicURL(t *testing.T) {
	client := &s3ClientStub{}
	storage := &Storage{
		client: client, bucket: "covers",
		publicBaseURL: "https://pub.example.test",
	}
	image := []byte("webp image")

	publicURL, objectKey, err := storage.Upload(context.Background(), image, "image/webp")
	if err != nil {
		t.Fatalf("Upload() error = %v", err)
	}
	if !strings.HasPrefix(objectKey, "covers/") || !strings.HasSuffix(objectKey, ".webp") {
		t.Fatalf("object key = %q, want covers/ UUID .webp", objectKey)
	}
	if publicURL != "https://pub.example.test/"+objectKey {
		t.Fatalf("public URL = %q, want base URL plus object key", publicURL)
	}
	if !bytes.Equal(client.body, image) || *client.putInput.ContentType != "image/webp" {
		t.Fatalf("uploaded body or content type did not match input")
	}
	if *client.putInput.Bucket != "covers" || *client.putInput.CacheControl != "public, max-age=31536000, immutable" {
		t.Fatalf("put request metadata was not set correctly")
	}
}

func TestDeleteOnlyDeletesObjectsInCoversPrefix(t *testing.T) {
	client := &s3ClientStub{}
	storage := &Storage{client: client, bucket: "covers"}

	if err := storage.Delete(context.Background(), "other/object.webp"); err == nil {
		t.Fatal("Delete() accepted a key outside covers/")
	}
	if client.deleteInput != nil {
		t.Fatal("DeleteObject() was called for a rejected key")
	}
	if err := storage.Delete(context.Background(), "covers/test.webp"); err != nil {
		t.Fatalf("Delete() error = %v", err)
	}
	if client.deleteInput == nil || *client.deleteInput.Key != "covers/test.webp" {
		t.Fatalf("DeleteObject() key = %v, want covers/test.webp", client.deleteInput)
	}
}

func TestUploadReturnsStorageError(t *testing.T) {
	client := &s3ClientStub{putErr: errors.New("R2 unavailable")}
	storage := &Storage{client: client, bucket: "covers", publicBaseURL: "https://pub.example.test"}

	_, _, err := storage.Upload(context.Background(), []byte("image"), "image/png")
	if err == nil || !strings.Contains(err.Error(), "put R2 object") {
		t.Fatalf("Upload() error = %v, want R2 upload error", err)
	}
}

func TestNewRejectsInvalidAccountID(t *testing.T) {
	_, err := New(Config{
		AccountID: "not-an-account-id", AccessKeyID: "access", SecretAccessKey: "secret",
		Bucket: "covers", PublicBaseURL: "https://pub.example.test",
	})
	if err == nil || !strings.Contains(err.Error(), "32 hexadecimal characters") {
		t.Fatalf("New() error = %v, want invalid account ID error", err)
	}
}

func TestGetReturnsStoredCover(t *testing.T) {
	client := &s3ClientStub{
		getOutput: &s3.GetObjectOutput{
			Body:          io.NopCloser(bytes.NewReader([]byte("webp image"))),
			ContentType:   stringPointer("image/webp"),
			ContentLength: int64Pointer(int64(len("webp image"))),
		},
	}
	storage := &Storage{client: client, bucket: "covers"}

	body, contentType, size, err := storage.Get(context.Background(),
		"covers/33333333-3333-4333-8333-333333333333.webp")
	if err != nil {
		t.Fatalf("Get() error = %v", err)
	}
	defer body.Close()
	if contentType != "image/webp" || size != int64(len("webp image")) {
		t.Fatalf("Get() metadata = %s, %d", contentType, size)
	}
	if client.getInput == nil || *client.getInput.Key != "covers/33333333-3333-4333-8333-333333333333.webp" {
		t.Fatalf("GetObject() request = %v", client.getInput)
	}
}

func stringPointer(value string) *string {
	return &value
}

func int64Pointer(value int64) *int64 {
	return &value
}
